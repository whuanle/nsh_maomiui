/** Grid dimensions in cells, matching Terminal.onResize (not CSS pixels). */
export interface TerminalSize { cols: number; rows: number }
export interface TerminalExit { code: number | null; signal?: string | null; error?: string | null }
export interface TerminalEvents {
  /** A flow-controlled producer waits for consumed before sending another frame. */
  output(data: string, consumed?: () => void): void;
  /** A producer that kept flooding after Ctrl+C has stopped reading the PTY. */
  paused?(resume: () => void): void;
  exit(result: TerminalExit): void;
  error(error: unknown): void;
}

/** An adapter owns its buffers. unsubscribe must detach listeners without stopping the process. */
export interface TerminalTransport {
  subscribe(events: TerminalEvents): () => void;
  write(data: string): void;
  /** Drop queued output at its source and deliver ETX to the current PTY. */
  interrupt?(): void;
  resize(size: TerminalSize): void;
  close(): void;
}

export type TerminalSource =
  | { create: (size: TerminalSize) => TerminalTransport; transport?: never }
  | { transport: TerminalTransport; create?: never };

export interface TerminalSession {
  readonly active: boolean;
  input(data: string): void;
  interrupt(): void;
  resize(size: TerminalSize): void;
  flush(): void;
  dispose(): void;
}

export function isTerminalPaste(data: string): boolean {
  // A single Return must reach the shell. Keep bracketed paste markers intact.
  return data.includes("\x1b[200~") || (data.length > 1 && /[\r\n]/.test(data));
}

function validSize({ cols, rows }: TerminalSize) {
  return [cols, rows].every(n => Number.isInteger(n) && n > 0 && n <= 4096);
}

/**
 * Bind one terminal grid to an existing transport (borrowed), or create one
 * (owned). Creation is deliberately explicit. Call dispose from owner cleanup.
 */
export function createTerminalSession(
  source: TerminalSource, size: TerminalSize, events: TerminalEvents,
): TerminalSession {
  if (!validSize(size)) throw new RangeError("Invalid initial terminal size");
  const transport = source.create ? source.create(size) : source.transport;
  let active = true;
  let dimensions = source.create ? { ...size } : undefined;
  let unsubscribe: (() => void) | undefined;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let pending = "";
  let receipt: (() => void) | undefined;
  function discard() {
    if (timer !== undefined) clearTimeout(timer);
    timer = undefined;
    pending = "";
    const consumed = receipt;
    receipt = undefined;
    return consumed;
  }
  function flush() {
    const chunk = pending;
    const consumed = discard();
    try { if (chunk) events.output(chunk); }
    finally { consumed?.(); }
  }
  function paint() {
    // Non-credit transports can still hand us a very large string. Yield
    // between slices, keeping any surrogate pair in the same native write.
    let n = 32 * 1024;
    if (pending.length <= n) return flush();
    const last = pending.charCodeAt(n - 1);
    if (last >= 0xd800 && last <= 0xdbff) n--;
    const part = pending.slice(0, n);
    pending = pending.slice(n);
    timer = setTimeout(paint, 12);
    events.output(part);
  }
  function end(result?: TerminalExit) {
    if (!active) return;
    active = false;
    try {
      unsubscribe?.();
    } finally {
      if (result) {
        flush();
        events.exit(result);
      } else {
        discard()?.();
        if (source.create) transport.close();
      }
    }
  }
  function interrupt() {
    if (!active) return;
    // Discard before dispatch: a transport can deliver a new prompt synchronously.
    const cancelled = discard();
    try {
      if (transport.interrupt) transport.interrupt();
      else transport.write("\x03");
    } catch (error) { events.error(error); }
    finally { cancelled?.(); }
  }
  function send(data: string) {
    if (!active || !data) return;
    if (data === "\x03") return interrupt();
    try { transport.write(data); }
    catch (error) { events.error(error); }
  }
  function resize(next: TerminalSize) {
    if (!active || !validSize(next) || (dimensions?.cols === next.cols && dimensions.rows === next.rows)) return;
    try {
      transport.resize(next);
      dimensions = { ...next };
    } catch (error) { events.error(error); }
  }
  try {
    unsubscribe = transport.subscribe({
      paused(resume) {
        if (active && events.paused) events.paused(resume);
        else resume();
      },
      output(chunk, consumed) {
        if (!active || !chunk) { consumed?.(); return; }
        if (receipt) flush();
        receipt = consumed;
        pending += chunk;
        timer ??= setTimeout(paint, 12);
      },
      error(error) { if (active) events.error(error); },
      exit: end,
    });
    // A borrowed process may have already exited by the time we attach.
    if (!active) unsubscribe();
    else resize(size);
  } catch (error) {
    end();
    throw error;
  }
  return {
    get active() { return active; },
    input: send, interrupt, resize, flush, dispose: () => end(),
  };
}
