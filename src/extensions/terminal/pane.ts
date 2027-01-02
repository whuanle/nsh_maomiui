import { signal } from "nsh";
import type { TerminalRef } from "nsh/base";
import {
  createTerminalSession, type TerminalExit, type TerminalSession, type TerminalSize, type TerminalTransport,
} from "./session";

export type TerminalPhase = "idle" | "starting" | "running" | "exited" | "failed" | "closed";

/**
 * One persistent grid per tab. start() waits for both the native ref and a
 * real cell size before creating an owned transport. Hiding a tab keeps its
 * session alive. Dispose it when removing the tab or its parent.
 */
export function createTerminalPane(
  create: (size: TerminalSize) => TerminalTransport,
  onOutput?: (data: string) => void,
  onExit?: (result: TerminalExit) => void,
) {
  const phase = signal<TerminalPhase>("idle");
  const grid = signal<TerminalSize>();
  const result = signal<TerminalExit>();
  const error = signal("");
  const snapshot = signal<string>();
  const changed = signal(false);
  const checkpoint = signal<string>();
  const paused = signal<{ resume: () => void }>();
  let saving = 0;
  let ref: Pick<TerminalRef, "focus" | "write" | "reset" | "text"> | undefined;
  let session: TerminalSession | undefined;
  let disposed = false;
  let request = 0;
  let writes = 0;
  const active = () => phase() === "running" || phase() === "starting";
  function resume() {
    request++;
    snapshot.set(undefined);
    changed.set(false);
  }
  function clear() {
    resume();
    saving++;
    checkpoint.set(undefined);
    session?.flush();
    ref?.reset();
  }
  function connect() {
    const size = grid();
    if (disposed || phase() !== "starting" || !ref || !size) return;
    clear();
    phase.set("running");
    try {
      session = createTerminalSession({ create }, size, {
        output(data) {
          writes++;
          ref?.write(data);
          if (snapshot() !== undefined) changed.set(true);
          onOutput?.(data);
        },
        paused(resume) { paused.set({ resume }); },
        exit(exit) {
          paused.set(undefined);
          result.set(exit);
          phase.set("exited");
          onExit?.(exit);
        },
        error(cause) { error.set(String(cause)); },
      });
    } catch (cause) {
      error.set(String(cause));
      phase.set("failed");
    }
  }
  function start() {
    if (disposed || active()) return;
    result.set(undefined);
    error.set("");
    phase.set("starting");
    connect();
  }
  function resize(size: TerminalSize) {
    if (disposed || ![size.cols, size.rows].every(n => Number.isInteger(n) && n >= 2 && n <= 4096)) return;
    grid.set(size);
    if (phase() === "starting") connect();
    else session?.resize(size);
  }
  async function inspect() {
    if (!ref || disposed) return;
    session?.flush();
    const stamp = ++request;
    const at = writes;
    try {
      const text = await ref.text();
      if (stamp !== request) return;
      snapshot.set(text.trimEnd());
      changed.set(at !== writes);
    } catch (cause) {
      if (stamp === request) error.set(String(cause));
    }
  }
  // Native grids can truncate their live rows when narrowed. Capture before
  // that layout settles. Never replay old escapes or write them to the PTY.
  async function preserve() {
    if (!ref || disposed || !grid()) return;
    session?.flush();
    const stamp = ++saving;
    try {
      const text = (await ref.text()).trimEnd();
      if (stamp === saving && text) checkpoint.set(text.slice(-512 * 1024));
    } catch (cause) {
      if (stamp === saving) error.set(String(cause));
    }
  }
  function close() {
    resume();
    paused.set(undefined);
    session?.dispose();
    session = undefined;
    phase.set("closed");
  }
  function interrupt() {
    paused.set(undefined);
    session?.interrupt();
  }
  function resumeOutput() {
    const pending = paused();
    paused.set(undefined);
    pending?.resume();
  }
  return {
    phase, grid, result, error, active, start, resize, close, clear, snapshot, changed, inspect, resume,
    preserve, checkpoint, paused: () => !!paused(), resumeOutput,
    bind(node: NonNullable<typeof ref>) { if (!disposed) { ref = node; connect(); } },
    focus() { if (active() && snapshot() === undefined) ref?.focus(); },
    input(data: string) { if (data === "\x03") interrupt(); else session?.input(data); },
    interrupt,
    dispose() { disposed = true; saving++; checkpoint.set(undefined); close(); ref = undefined; },
  };
}

export type TerminalPane = ReturnType<typeof createTerminalPane>;
