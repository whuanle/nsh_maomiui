import { createWebDocument, WebMessageError, type WebCallOptions, type WebMessageFailure } from "./index";

export type WebCommand = (input: unknown, signal: AbortSignal) => unknown;
export interface WebBridgeOptions {
  /** Application-owned HTML. Place head before any page scripts, and give those scripts the nonce. */
  render: (assets: { head: string; nonce: string }) => string;
  /** These are the only host functions that this document can invoke. */
  commands: Record<string, WebCommand>;
  onError?: (code: WebMessageFailure) => void;
}

/** Decode untrusted JSON before passing it to the application or an NSH native module. */
export function webCommand<T, R>(
  decode: (input: unknown) => T,
  run: (input: T, signal: AbortSignal) => R | Promise<R>,
): WebCommand {
  return (input, signal) => run(decode(input), signal);
}

type AsyncArgs<A extends unknown[]> = {
  [K in keyof A]: A[K] extends (...args: infer P) => infer R ? (...args: P) => R | Promise<R> : A[K]
};

/**
 * NSH 0.11 generates synchronous callback types even for Callback::call_async.
 * Only use this adapter for Rust commands that await all their callbacks.
 */
export function withAsyncCallbacks<A extends unknown[], R>(
  command: (...args: A) => Promise<R>,
): (...args: AsyncArgs<A>) => Promise<R> {
  return command as unknown as (...args: AsyncArgs<A>) => Promise<R>;
}

const namePattern = /^[A-Za-z][A-Za-z0-9_-]{0,63}$/;
export function createWebBridge(options: WebBridgeOptions) {
  const commands = new Map(Object.entries(options.commands));
  for (const [name, run] of commands) {
    if (!namePattern.test(name) || typeof run !== "function") throw TypeError("Invalid web command");
  }
  let ready = "";
  const transport = createWebDocument({
    render(channel) {
      const nonce = crypto.randomUUID();
      ready = JSON.stringify({ channel, type: "ready" });
      const head = `<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'nonce-${nonce}'; style-src 'unsafe-inline'; img-src data:; base-uri 'none'; form-action 'none'; frame-src 'none'">
<script nonce="${nonce}">${client(channel)}</script>`;
      return options.render({ head, nonce });
    },
    decode(raw: unknown) {
      if (!raw || typeof raw !== "object" || Array.isArray(raw)) throw TypeError();
      const { name, args } = raw as { name?: unknown; args?: unknown };
      const run = typeof name === "string" && commands.get(name);
      if (!run) throw TypeError();
      return { run, args };
    },
    handle: (request, signal) => request.run(request.args, signal),
    onError: options.onError,
  });
  const document = {
    ...transport,
    connect(post: (message: string) => void) {
      transport.connect(post);
      // A script may call invoke during parsing, before native onLoad attaches the receiver.
      post(ready);
    },
  };
  function call<T>(name: string, args: unknown, decode: (result: unknown) => T, options?: WebCallOptions) {
    if (!namePattern.test(name)) return Promise.reject<T>(new WebMessageError("malformed"));
    return document.request({ name, args }, decode, options);
  }
  return { document, call, close: document.close };
}

// Runs in the HTML engine (not the app's QuickJS context). Never embed a caller's
// text as JS source. Only the generated UUID and the static name pattern enter here.
function client(channel: string) {
  return String.raw`(() => {
  "use strict";
  const key = ${JSON.stringify(channel)}, names = ${namePattern};
  const commands = new Map(), pending = new Map(), active = new Map();
  let next = 0, ready = false, closed = false;
  function encode(frame) {
    const data = JSON.stringify({ ...frame, channel: key });
    if (data.length > 16384) throw Error("malformed");
    return data;
  }
  function post(data) { window.nsh.postMessage(data); }
  function invoke(name, args = null, options = {}) {
    return new Promise((resolve, reject) => {
      if (closed) throw Error("closed");
      if (typeof name !== "string" || !names.test(name)) throw Error("malformed");
      if (pending.size >= 32) throw Error("unavailable");
      if (options.signal?.aborted) throw Error("cancelled");
      const id = "page-" + ++next;
      const data = encode({ type: "request", id, payload: { name, args } });
      function finish(value, error) {
        if (!pending.delete(id)) return;
        clearTimeout(timer);
        options.signal?.removeEventListener("abort", cancel);
        if (ready && (error === "timeout" || error === "cancelled")) {
          try { post(encode({ type: "cancel", id })); } catch {}
        }
        if (error) reject(Error(error));
        else resolve(value);
      }
      function cancel() { finish(null, "cancelled"); }
      const timer = setTimeout(() => finish(null, "timeout"), options.timeoutMs ?? 5000);
      function send() { try { post(data); } catch { finish(null, "unavailable"); } }
      pending.set(id, { finish, send });
      options.signal?.addEventListener("abort", cancel, { once: true });
      if (ready) send();
    });
  }
  function handle(name, fn) {
    if (closed || typeof name !== "string" || !names.test(name) || typeof fn !== "function" || commands.has(name)) {
      throw TypeError("Invalid or duplicate page command");
    }
    commands.set(name, fn);
    return () => { if (commands.get(name) === fn) commands.delete(name); };
  }
  window.addEventListener("message", async event => {
    if (closed || typeof event.data !== "string" || event.data.length > 16384) return;
    let frame;
    try { frame = JSON.parse(event.data); } catch { return; }
    if (frame?.channel !== key) return;
    const { type, id, payload } = frame;
    if (type === "ready" && !ready) {
      ready = true;
      for (const item of pending.values()) item.send();
      return;
    }
    if (!ready || typeof id !== "string" || !/^[A-Za-z0-9_-]{1,80}$/.test(id)) return;
    if (type === "reply") return pending.get(id)?.finish(payload, frame.error ? "rejected" : undefined);
    if (type === "cancel") { active.get(id)?.abort(); active.delete(id); return; }
    if (type !== "request" || active.has(id) || active.size >= 32) return;
    const controller = new AbortController();
    active.set(id, controller);
    try {
      const fn = commands.get(payload?.name);
      if (!fn) throw Error();
      const value = await fn(payload.args, controller.signal);
      if (!controller.signal.aborted) post(encode({ type: "reply", id, payload: value }));
    } catch {
      if (!controller.signal.aborted) {
        try { post(encode({ type: "reply", id, error: "rejected" })); } catch {}
      }
    } finally {
      if (active.get(id) === controller) active.delete(id);
    }
  });
  window.addEventListener("pagehide", () => {
    closed = true;
    for (const item of pending.values()) item.finish(null, "closed");
    for (const item of active.values()) item.abort();
    active.clear();
    commands.clear();
  }, { once: true });
  Object.defineProperty(window, "maomi", { value: Object.freeze({ invoke, handle }) });
})();`;
}
