//! One PTY per process, attached to a local shell or the system SSH client.
//! stdin carries input, resize, output credits and interrupt requests.
//! --flow frames terminal output for the GUI. No listener or remote API.
mod flow;
use anyhow::{bail, ensure, Context, Result};
use portable_pty::{native_pty_system, CommandBuilder, PtySize};
use serde::Deserialize;
use std::{
    io::{self, BufRead, Read, Write},
    sync::{
        mpsc::{sync_channel, RecvTimeoutError},
        Arc,
    },
    thread,
    time::Duration,
};

#[derive(Deserialize)]
#[serde(untagged, deny_unknown_fields)]
enum Message {
    Input { data: String },
    Resize { cols: u16, rows: u16 },
    Ack { ack: u64 },
    Interrupt { interrupt: u64 },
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

fn shell(desktop: bool) -> CommandBuilder {
    #[cfg(windows)]
    let mut cmd =
        CommandBuilder::new(std::env::var_os("ComSpec").unwrap_or_else(|| "cmd.exe".into()));
    #[cfg(windows)]
    cmd.args(["/d", "/q"]);
    #[cfg(target_os = "macos")]
    let mut cmd = CommandBuilder::new("/bin/zsh");
    #[cfg(target_os = "macos")]
    cmd.args(["-f", "-i"]);
    // The desktop shell skips zshrc. Let BSD ls color a TTY and keep pipes plain.
    #[cfg(target_os = "macos")]
    if desktop && std::env::var_os("CLICOLOR").is_none() && std::env::var_os("NO_COLOR").is_none() {
        cmd.env("CLICOLOR", "1");
    }
    #[cfg(all(unix, not(target_os = "macos")))]
    let mut cmd = CommandBuilder::new("/bin/sh");
    #[cfg(all(unix, not(target_os = "macos")))]
    cmd.arg("-i");
    #[cfg(target_os = "macos")]
    cmd.env(
        "PS1",
        if desktop {
            "%F{cyan}%~%f %F{green}❯%f "
        } else {
            "maomi > "
        },
    );
    #[cfg(all(unix, not(target_os = "macos")))]
    cmd.env("PS1", if desktop { "$ " } else { "maomi > " });
    #[cfg(windows)]
    let _ = desktop;
    cmd
}

fn ssh(host: &str, port: &str, user: &str, identity: &str) -> Result<CommandBuilder> {
    // Revalidate at the process boundary. No free-form options or remote command.
    let name = |s: &str| {
        !s.starts_with('-')
            && s.bytes()
                .all(|c| c.is_ascii_alphanumeric() || b"._-".contains(&c))
    };
    ensure!(
        !host.is_empty()
            && host.len() <= 253
            && (name(host) || host.parse::<std::net::Ipv6Addr>().is_ok()),
        "invalid SSH host"
    );
    ensure!(user.len() <= 128 && name(user), "invalid SSH user");
    #[cfg(windows)]
    let mut cmd = CommandBuilder::new(
        std::path::PathBuf::from(std::env::var_os("SystemRoot").context("missing SystemRoot")?)
            .join(r"System32\OpenSSH\ssh.exe"),
    );
    #[cfg(unix)]
    let mut cmd = CommandBuilder::new("ssh");
    cmd.args([
        "-tt",
        "-o",
        "StrictHostKeyChecking=ask",
        "-o",
        "ForwardAgent=no",
        "-o",
        "ConnectTimeout=15",
    ]);
    if !port.is_empty() {
        ensure!(
            port.bytes().all(|b| b.is_ascii_digit()) && port.parse::<u16>().is_ok_and(|p| p > 0),
            "invalid SSH port"
        );
        cmd.args(["-p", port]);
    }
    if !user.is_empty() {
        cmd.args(["-l", user]);
    }
    if !identity.is_empty() {
        ensure!(
            identity.len() <= 1024
                && !identity.chars().any(char::is_control)
                && (identity.starts_with("~/") || std::path::Path::new(identity).is_absolute()),
            "invalid identity path"
        );
        cmd.args(["-o", "IdentitiesOnly=yes", "-i", identity]);
    }
    cmd.args(["--", host]);
    Ok(cmd)
}

fn program(args: &[String]) -> Result<CommandBuilder> {
    let mut cmd = match args {
        [] => shell(false),
        [mode] if mode == "local" => shell(true),
        [mode, host, port, user, identity] if mode == "ssh" => ssh(host, port, user, identity)?,
        _ => bail!("invalid PTY target"),
    };
    let mut cwd = std::env::current_dir()?;
    if !args.is_empty() {
        if let Some(home) = std::env::home_dir().filter(|path| path.is_dir()) {
            cwd = home;
        }
    }
    cmd.cwd(cwd);
    cmd.env("TERM", "xterm-256color");
    cmd.env("COLORTERM", "truecolor");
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
    let mut args = std::env::args().skip(1).peekable();
    let cols = args.next().unwrap_or_else(|| "80".into()).parse()?;
    let rows = args.next().unwrap_or_else(|| "24".into()).parse()?;
    let window = args
        .next_if_eq("--flow")
        .map(|_| Arc::new(flow::Window::default()));
    let command = program(&args.collect::<Vec<_>>())?;
    let pair = native_pty_system().openpty(size(cols, rows)?)?;
    let mut reader = pair.master.try_clone_reader()?;
    let mut writer = pair.master.take_writer()?;
    let mut child = pair
        .slave
        .spawn_command(command)
        .context("启动终端程序失败，请检查 Shell 或 OpenSSH 是否已安装")?;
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
    let output_window = window.clone();
    thread::spawn(move || {
        if let Some(flow) = output_window {
            let _ = flow.stream(reader);
        } else {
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
                    Message::Ack { ack } => {
                        if let Some(flow) = &window {
                            flow.ack(ack);
                        }
                    }
                    Message::Interrupt { interrupt } => {
                        if let Some(flow) = &window {
                            flow.interrupt(interrupt);
                        }
                        // Send the terminal's interrupt character. Signalling the local
                        // ssh process directly would tear down the remote session.
                        writer.write_all(b"\x03")?;
                    }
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
    if let Some(flow) = window {
        flow.finish();
    }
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

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn ssh_uses_individual_arguments_and_requires_a_host() {
        let cmd = ssh("::1", "2222", "demo", "~/.ssh/demo key").unwrap();
        let args: Vec<_> = cmd.get_argv().iter().map(|s| s.to_str().unwrap()).collect();
        assert!(args.ends_with(&[
            "-p",
            "2222",
            "-l",
            "demo",
            "-o",
            "IdentitiesOnly=yes",
            "-i",
            "~/.ssh/demo key",
            "--",
            "::1"
        ]));
        assert!(ssh("my-dev", "", "", "")
            .unwrap()
            .get_argv()
            .ends_with(&["--".into(), "my-dev".into()]));
        for host in ["", "-V", "a b", "host;ls", "a\nb", "bad:port", "user@host"] {
            assert!(ssh(host, "", "", "").is_err());
        }
        for port in ["0", "65536", "+22", "-p"] {
            assert!(ssh("host", port, "", "").is_err());
        }
        assert!(ssh("host", "", "x y", "").is_err());
        assert!(ssh("host", "", "", "-v").is_err());
        assert!(program(&["ssh".into()]).is_err());
    }
}
