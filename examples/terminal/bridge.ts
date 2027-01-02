import process from "process";
import { appInfo } from "nsh";
import type { TerminalEvents, TerminalExit, TerminalSize, TerminalTransport } from "maomi-ui-terminal";

/** The original local example keeps its app-data cwd and plain prompt. */
export function openLocalPty(size: TerminalSize): TerminalTransport {
  if (process.env.MAOMI_PTY_READY !== "1") throw new Error("无法连接本地终端，请重新打开应用。");
  return spawnPty("maomi-pty", size, []);
}

export interface SshTarget {
  host: string;
  port: string;
  user: string;
  identity: string;
}

/** The desktop tool starts in HOME or runs OpenSSH directly, never via a shell. */
export function openDesktopPty(size: TerminalSize, ssh?: SshTarget): TerminalTransport {
  const development = appInfo().development;
  if (development && process.env.MAOMI_PTY_READY !== "1") {
    throw Error("请在仓库根目录使用 node apps/terminal-studio/start.mjs 启动。");
  }
  const helper = development ? "maomi-pty" : "asset:/maomi-pty";
  return spawnPty(helper, size, ssh ? ["ssh", ssh.host, ssh.port, ssh.user, ssh.identity] : ["local"]);
}

function spawnPty(helper: string, { cols, rows }: TerminalSize, args: string[]): TerminalTransport {
  const child = process.spawn(helper, [String(cols), String(rows), ...args], { stdin: "pipe" });
  const listeners = new Set<TerminalEvents>();
  let closing = false;
  let exit: TerminalExit | undefined;
  let kill: ReturnType<typeof setTimeout> | undefined;
  let error = "";
  child.on("stdout", data => { for (const listener of listeners) listener.output(data); });
  child.on("stderr", detail => { error = (error + detail).slice(-512); });
  child.on("exit", result => {
    if (kill !== undefined) clearTimeout(kill);
    exit = { code: result.code ?? null, signal: result.signal, error: result.error || error || null };
    for (const listener of listeners) listener.exit(exit);
    listeners.clear();
    child.dispose();
  });
  function send(message: TerminalSize | { data: string }) {
    if (!closing && !exit) child.write(JSON.stringify(message) + "\n");
  }
  return {
    subscribe(listener) {
      if (exit) listener.exit(exit);
      else listeners.add(listener);
      return () => listeners.delete(listener);
    },
    write(data) { send({ data }); },
    resize(size) { send(size); },
    close() {
      if (closing || exit) return;
      closing = true;
      kill = setTimeout(() => { if (!exit) child.kill(); }, 1500);
      try { child.end(); } catch { if (!exit) child.kill(); }
    },
  };
}
