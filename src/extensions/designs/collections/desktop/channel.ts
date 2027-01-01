import { batch, cleanup, computed, signal } from "nsh";

export interface DesktopSample {
  /** Round trip to this source. Missing values are never treated as zero. */
  latencyMs: number | null;
  detail?: string;
  typing?: boolean;
  /** An adapter may repeat the latest message on subsequent polls. */
  incoming?: { id: string; text: string };
}

export interface DesktopLink {
  /** null means no new telemetry. The previous reading can still expire. */
  read(signal: AbortSignal): Promise<DesktopSample | null>;
  /** Resolve only on acknowledgement. A retry reuses the same client ID. */
  send(message: { id: string; text: string }, signal: AbortSignal): Promise<string | void>;
  close?(): void;
}

export interface DesktopSource {
  name: string;
  kind: "simulation" | "local" | "service";
  open(signal: AbortSignal): Promise<DesktopLink>;
}

export type DesktopMessage = {
  readonly id: string;
  readonly text: string;
  readonly status: "sending" | "sent" | "failed" | "received";
};

export interface DesktopConnectionOptions {
  intervalMs?: number;
  staleAfterMs?: number;
  timeoutMs?: number;
  alertMs?: number;
}

/** Owns a single source. Replacing it never forwards a draft to a different recipient. */
export function createDesktopConnection(source: DesktopSource, options: DesktopConnectionOptions = {}) {
  const positive = (n: number | undefined, fallback: number) => n && n > 0 && Number.isFinite(n) ? n : fallback;
  const phase = signal<"offline" | "connecting" | "online" | "lost">("offline");
  const sample = signal<DesktopSample | null>(null);
  const expired = signal(false);
  const messages = signal<readonly DesktopMessage[]>([]);
  // Session totals survive reordering, dismissal and the 24-row history cap.
  // Change only after accepting a new incoming message or a current ACK.
  const receivedCount = signal(0);
  const sentCount = signal(0);
  const seen = new Set<string>();
  const prefix = Date.now().toString(36) + "-" + Math.random().toString(36).slice(2) + "-";
  let count = 0;
  let disposed = false;
  let connection: AbortController | undefined;
  let link: DesktopLink | undefined;
  let timer: number | undefined;
  let expiry: number | undefined;
  let reading = false;
  const quality = computed(() => {
    if (phase() !== "online") return "offline";
    if (expired()) return "stale";
    const latency = sample()?.latencyMs;
    if (latency == null) return "unknown";
    return latency >= positive(options.alertMs, 250) ? "alert" : "normal";
  });

  function close(current: DesktopLink | undefined) {
    try { current?.close?.(); } catch { /* A broken transport cannot block cleanup. */ }
  }

  function disconnect(lost = false) {
    const previous = connection;
    const previousLink = link;
    connection = undefined;
    link = undefined;
    reading = false;
    clearTimeout(timer);
    clearTimeout(expiry);
    batch(() => {
      phase.set(lost ? "lost" : "offline");
      sample.set(null);
      expired.set(false);
      messages.update(items => items.map(item => item.status === "sending" ? { ...item, status: "failed" } : item));
    });
    previous?.abort();
    close(previousLink);
  }

  // A deadline must also work with an adapter that ignores cancellation.
  async function wait<T>(session: AbortController, request: Promise<T>) {
    const id = setTimeout(() => { if (connection === session) disconnect(true); }, positive(options.timeoutMs, 8000));
    let abort!: () => void;
    const interrupted = new Promise<never>((_, reject) => {
      abort = () => reject(new Error("Disconnected"));
      if (session.signal.aborted) abort();
      else session.signal.addEventListener("abort", abort);
    });
    try { return await Promise.race([request, interrupted]); }
    finally { clearTimeout(id); session.signal.removeEventListener("abort", abort); }
  }

  function append(message: DesktopMessage) {
    const items = [...messages()];
    if (items.length >= 24) {
      const index = items.findIndex(item => item.status === "sent" || item.status === "received");
      if (index < 0) return false;
      items.splice(index, 1);
    }
    batch(() => {
      messages.set([...items, message]);
      if (message.status === "received") receivedCount.update(n => n + 1);
    });
    return true;
  }

  async function refresh() {
    const session = connection;
    if (!session || !link || reading) return;
    reading = true;
    clearTimeout(timer);
    try {
      const next = await wait(session, link.read(session.signal));
      if (session !== connection) return;
      if (next) {
        const ms = next.latencyMs;
        const incoming = next.incoming;
        batch(() => {
          sample.set({ ...next, latencyMs: ms !== null && Number.isFinite(ms) && ms >= 0 ? ms : null });
          expired.set(false);
          if (incoming?.id && incoming.text && !seen.has(incoming.id) &&
            append({ id: "remote-" + incoming.id, text: incoming.text, status: "received" })) {
            seen.add(incoming.id);
            if (seen.size > 128) seen.delete(seen.values().next().value!);
          }
        });
        clearTimeout(expiry);
        expiry = setTimeout(() => { if (session === connection) expired.set(true); }, positive(options.staleAfterMs, 5000));
      }
    } catch { if (session === connection) disconnect(true); }
    finally {
      if (session === connection) {
        reading = false;
        timer = setTimeout(refresh, Math.max(100, positive(options.intervalMs, 1000)));
      }
    }
  }

  async function connect() {
    if (disposed || connection) return false;
    const session = new AbortController();
    connection = session;
    phase.set("connecting");
    let opening: Promise<DesktopLink> | undefined;
    try {
      opening = source.open(session.signal);
      const opened = await wait(session, opening);
      if (session !== connection) { close(opened); return false; }
      link = opened;
      phase.set("online");
      void refresh();
      return true;
    } catch {
      // A transport that finishes opening after cancellation still owns a handle.
      void opening?.then(close, () => {});
      if (session === connection) disconnect(true);
      return false;
    }
  }

  function updateStatus(id: string, status: DesktopMessage["status"]) {
    messages.update(items => items.map(item => item.id === id ? { ...item, status } : item));
  }

  async function deliver(id: string, text: string, session: AbortController, target: DesktopLink) {
    try {
      const reply = await wait(session, target.send({ id, text }, session.signal));
      if (session !== connection) return;
      batch(() => {
        updateStatus(id, "sent");
        sentCount.update(n => n + 1);
        if (reply) append({ id: "reply-" + id, text: reply, status: "received" });
      });
    } catch {
      if (session === connection) updateStatus(id, "failed");
    }
  }

  function send(text: string) {
    if (!connection || !link || !text.trim()) return false;
    const id = prefix + (++count);
    if (!append({ id, text, status: "sending" })) return false;
    void deliver(id, text, connection, link);
    return true;
  }

  function retry(id: string) {
    const item = messages().find(item => item.id === id);
    if (!connection || !link || item?.status !== "failed") return false;
    updateStatus(id, "sending");
    void deliver(id, item.text, connection, link);
    return true;
  }

  function dismiss(id: string) {
    messages.update(items => items.filter(item => item.id !== id || item.status === "sending"));
  }

  return {
    phase: () => phase(), quality, sample: () => sample(), messages: () => messages(),
    sentCount: () => sentCount(), receivedCount: () => receivedCount(),
    connect, disconnect: () => disconnect(), refresh, send, retry, dismiss,
    dispose() { if (disposed) return; disposed = true; disconnect(); seen.clear(); },
  };
}

/** Create a connection in a component and stop all transport work when the owner unmounts. */
export function useDesktopConnection(source: DesktopSource, options?: DesktopConnectionOptions) {
  const connection = createDesktopConnection(source, options);
  cleanup(connection.dispose);
  return connection;
}
