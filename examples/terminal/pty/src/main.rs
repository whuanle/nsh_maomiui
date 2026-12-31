//! One local PTY per process. stdin carries framed input/resize requests.
//! stdout is exclusively terminal output. There is no listener or remote API.
use anyhow::{ensure, Result};
use portable_pty::{native_pty_system, CommandBuilder, PtySize};
use serde::Deserialize;
use std::{
    io::{self, BufRead, Read, Write},
    sync::mpsc::{sync_channel, RecvTimeoutError},
    thread,
    time::Duration,
};

#[derive(Deserialize)]
#[serde(untagged, deny_unknown_fields)]
enum Message {
    Input { data: String },
    Resize { cols: u16, rows: u16 },
}

fn size(cols: u16, rows: u16) -> Result<PtySize> {
    ensure!(
        (1..=4096).contains(&cols) && (1..=4096).contains(&rows),
        "invalid PTY size"
    );
    Ok(PtySize {
        cols,
        rows,
        ..PtySize::default()
    })
}

fn shell() -> Result<CommandBuilder> {
    #[cfg(windows)]
    let mut cmd =
        CommandBuilder::new(std::env::var_os("ComSpec").unwrap_or_else(|| "cmd.exe".into()));
    #[cfg(windows)]
    cmd.args(["/d", "/q"]);
    #[cfg(target_os = "macos")]
    let mut cmd = CommandBuilder::new("/bin/zsh");
    #[cfg(target_os = "macos")]
    cmd.args(["-f", "-i"]);
    #[cfg(all(unix, not(target_os = "macos")))]
    let mut cmd = CommandBuilder::new("/bin/sh");
    #[cfg(all(unix, not(target_os = "macos")))]
    cmd.arg("-i");
    cmd.cwd(std::env::current_dir()?);
    cmd.env("TERM", "xterm-256color");
    cmd.env("COLORTERM", "truecolor");
    #[cfg(unix)]
    cmd.env("PS1", "maomi > ");
    Ok(cmd)
}

// portable-pty creates a new Unix session with the shell as its leader.
// Never signal a group that is no longer our live PTY's foreground job.
#[cfg(unix)]
fn stop_job(master: &dyn portable_pty::MasterPty, shell: u32) {
    use nix::{
        sys::signal::{killpg, Signal},
        unistd::{getsid, Pid},
    };
    let Some(group) = master.process_group_leader().filter(|id| *id > 1) else {
        return;
    };
    let pid = Pid::from_raw(group);
    for signal in [Signal::SIGHUP, Signal::SIGTERM, Signal::SIGKILL] {
        if master.process_group_leader() != Some(group)
            || getsid(Some(pid)).ok().map(|id| id.as_raw() as u32) != Some(shell)
            || killpg(pid, signal).is_err()
            || signal == Signal::SIGKILL
        {
            return;
        }
        thread::sleep(Duration::from_millis(40));
    }
}

fn run() -> Result<u32> {
    #[cfg(unix)]
    let quitting = {
        use signal_hook::{
            consts::signal::{SIGHUP, SIGINT, SIGTERM},
            flag,
        };
        let requested = std::sync::Arc::new(std::sync::atomic::AtomicBool::new(false));
        for signal in [SIGHUP, SIGINT, SIGTERM] {
            flag::register(signal, requested.clone())?;
        }
        requested
    };
    let mut args = std::env::args().skip(1);
    let cols = args.next().unwrap_or_else(|| "80".into()).parse()?;
    let rows = args.next().unwrap_or_else(|| "24".into()).parse()?;
    let pair = native_pty_system().openpty(size(cols, rows)?)?;
    let mut reader = pair.master.try_clone_reader()?;
    let mut writer = pair.master.take_writer()?;
    let mut child = pair.slave.spawn_command(shell()?)?;
    drop(pair.slave);

    // A bounded channel lets a slow PTY apply backpressure to the pipe.
    let (send, controls) = sync_channel(32);
    thread::spawn(move || {
        let mut input = io::stdin().lock();
        loop {
            let mut line = String::new();
            if !matches!(input.by_ref().take(1024 * 1024).read_line(&mut line), Ok(n) if n > 0) {
                break;
            }
            if !line.ends_with('\n') || send.send(serde_json::from_str::<Message>(&line)).is_err() {
                break;
            }
        }
    });
    let (finished, drain) = sync_channel(1);
    thread::spawn(move || {
        let mut output = io::stdout().lock();
        let mut buf = [0; 16384];
        while let Ok(n) = reader.read(&mut buf) {
            if n == 0
                || output
                    .write_all(&buf[..n])
                    .and_then(|_| output.flush())
                    .is_err()
            {
                break;
            }
        }
        let _ = finished.send(());
    });

    let result = (|| -> Result<Option<u32>> {
        loop {
            if let Some(status) = child.try_wait()? {
                return Ok(Some(status.exit_code()));
            }
            #[cfg(unix)]
            if quitting.load(std::sync::atomic::Ordering::Relaxed) {
                return Ok(None);
            }
            match controls.recv_timeout(Duration::from_millis(40)) {
                Ok(request) => match request? {
                    Message::Input { data } => writer.write_all(data.as_bytes())?,
                    Message::Resize { cols, rows } => pair.master.resize(size(cols, rows)?)?,
                },
                Err(RecvTimeoutError::Timeout) => continue,
                Err(RecvTimeoutError::Disconnected) => return Ok(None),
            }
        }
    })();
    if !matches!(result, Ok(Some(_))) {
        // A foreground job can be a different process group from its shell.
        #[cfg(unix)]
        if let Some(pid) = child.process_id() {
            stop_job(&*pair.master, pid);
        }
        let _ = child.kill();
        child.wait()?;
    }
    drop(writer);
    drop(pair.master);
    // Drain the trailing prompt/output, without hanging on a detached program.
    let _ = drain.recv_timeout(Duration::from_millis(500));
    Ok(result?.unwrap_or(0))
}

fn main() {
    match run() {
        Ok(status) => std::process::exit(status as i32),
        Err(error) => {
            eprintln!("PTY: {error:#}");
            std::process::exit(125);
        }
    }
}
