/** Grid dimensions in cells, matching Terminal.onResize (not CSS pixels). */
export interface TerminalSize { cols: number; rows: number }
export interface TerminalExit { code: number | null; signal?: string | null; error?: string | null }
export interface TerminalEvents {
  output(data: string): void;
  exit(result: TerminalExit): void;
  error(error: unknown): void;
}

/** An adapter owns its buffers. unsubscribe must detach listeners without stopping the process. */
export interface TerminalTransport {
  subscribe(events: TerminalEvents): () => void;
  write(data: string): void;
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
  function flush() {
    if (timer !== undefined) clearTimeout(timer);
    timer = undefined;
    const chunk = pending;
    pending = "";
    if (chunk) events.output(chunk);
  }
  function end(result?: TerminalExit) {
    if (!active) return;
    active = false;
    if (timer !== undefined) clearTimeout(timer);
    try {
      unsubscribe?.();
    } finally {
      if (result) {
        flush();
        events.exit(result);
      } else {
        pending = "";
        if (source.create) transport.close();
      }
    }
  }
  function send(data: string) {
    if (!active || !data) return;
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
      output(chunk) {
        if (!active || !chunk) return;
        pending += chunk;
        // Drain early under load, preserving escape sequences and all bytes.
        if (pending.length >= 64 * 1024) flush();
        else timer ??= setTimeout(flush, 12);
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
    input: send, interrupt: () => send("\x03"), resize, flush, dispose: () => end(),
  };
}
