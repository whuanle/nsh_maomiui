import process from "process";
import type { TerminalEvents, TerminalExit, TerminalSize, TerminalTransport } from "maomi-ui-terminal";

/** Local-only. The manifest grants exactly this helper, found via launch.mjs. */
export function openLocalPty({ cols, rows }: TerminalSize): TerminalTransport {
  if (process.env.MAOMI_PTY_READY !== "1") throw new Error("node examples/terminal/launch.mjs");
  const child = process.spawn("maomi-pty", [String(cols), String(rows)], { stdin: "pipe" });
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
