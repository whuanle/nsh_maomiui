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

fn run() -> Result<u32> {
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
            match controls.recv_timeout(Duration::from_millis(80)) {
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
        if let Some(group) = pair.master.process_group_leader().filter(|id| *id > 1) {
            use nix::{
                sys::signal::{killpg, Signal},
                unistd::Pid,
            };
            let _ = killpg(Pid::from_raw(group), Signal::SIGHUP);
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
