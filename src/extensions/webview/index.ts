import { withComponentStyles } from "maomi-ui";
import { platform, signal, untracked, WebView as NativeWebView, type WebViewNavigation, type WebViewProps, type WebViewRef } from "nsh";

export const WebView = withComponentStyles("WebView", NativeWebView);
export type { WebViewProps, WebViewRef, WebViewNavigation } from "nsh";

/** Check the runtime without mounting a view or navigating to a page. */
export async function canMountWebView(): Promise<boolean> {
  if (platform.idiom === "terminal" || platform.name !== platform.os) return false;
  try {
    return await WebView.available();
  } catch {
    return false;
  }
}

/** A validated user address. A host pattern must be a literal host, never a wildcard. */
export function webAddress(input: string): URL | undefined {
  const raw = input.trim();
  if (!raw || raw.length > 4096 || /[\s\\\u0000-\u001f\u007f]/.test(raw)) return;
  if (raw.includes("://") && !/^https?:\/\//i.test(raw)) return;
  try {
    const url = new URL(/^https?:\/\//i.test(raw) ? raw : "https://" + raw);
    if (!["http:", "https:"].includes(url.protocol) || url.username || url.password) return;
    if (!/^[a-z0-9.-]+$/i.test(url.hostname) || url.hostname.split(".").some(part =>
      !part.length || part.length > 63 || part.startsWith("-") || part.endsWith("-"))) return;
    if (!url.hostname.includes(".") && url.hostname !== "localhost") return;
    return url;
  } catch { return; }
}

export type WebMessageFailure = "untrusted" | "malformed" | "timeout" | "cancelled" | "closed" | "unavailable" | "rejected";
export class WebMessageError extends Error {
  constructor(public readonly code: WebMessageFailure) {
    super(code);
  }
}

export interface WebDocumentOptions<Request, Response> {
  /** App-owned, self-contained HTML only. Keep the per-document key out of URLs, storage and logs. */
  render: (key: string) => string;
  decode: (payload: unknown) => Request;
  handle: (request: Request, signal: AbortSignal) => Response | Promise<Response>;
  onError?: (code: WebMessageFailure) => void;
}
export interface WebCallOptions {
  timeoutMs?: number;
  signal?: AbortSignal;
}
const maxMessage = 16384;
type Frame = { channel: string; id: string; type: "request" | "reply" | "cancel"; payload?: unknown; error?: string };

/**
 * One private channel per immutable local document. NSH's onMessage has no sender
 * origin, so this is never connected to a navigable URL or user-supplied HTML.
 */
export function createWebDocument<Request, Response>(options: WebDocumentOptions<Request, Response>) {
  const key = crypto.randomUUID();
  const html = options.render(key);
  let post: ((data: string) => void) | undefined;
  let closed = false;
  const waiting = new Map<string, (payload: unknown, error?: WebMessageFailure) => void>();
  const incoming = new Map<string, AbortController>();
  function fail(code: WebMessageFailure) {
    try { options.onError?.(code); } catch { /* Observers do not control channel cleanup. */ }
  }
  function send(frame: Omit<Frame, "channel">) {
    const data = JSON.stringify({ ...frame, channel: key });
    if (data.length > maxMessage) throw new WebMessageError("malformed");
    if (!post) throw new WebMessageError("unavailable");
    post(data);
  }
  function close() {
    if (closed) return;
    closed = true;
    post = undefined;
    for (const settle of waiting.values()) settle(undefined, "closed");
    for (const controller of incoming.values()) controller.abort();
    incoming.clear();
  }
  async function receive(data: string) {
    if (!post || closed) return;
    let frame: Frame;
    try {
      if (typeof data !== "string" || data.length > maxMessage) throw Error();
      frame = JSON.parse(data);
      if (!frame || frame.channel !== key) return fail("untrusted");
      if (typeof frame.id !== "string" || !/^[a-zA-Z0-9_-]{1,80}$/.test(frame.id)) throw Error();
    } catch { return fail("malformed"); }
    const id = frame.id;
    if (frame.type === "reply") return waiting.get(id)?.(frame.payload, frame.error ? "rejected" : undefined);
    if (frame.type === "cancel") {
      incoming.get(id)?.abort();
      incoming.delete(id);
      return;
    }
    if (frame.type !== "request" || incoming.has(id) || incoming.size >= 32) return fail("malformed");
    const controller = new AbortController();
    incoming.set(id, controller);
    try {
      const payload = await options.handle(options.decode(frame.payload), controller.signal);
      if (!controller.signal.aborted) send({ type: "reply", id, payload });
    } catch {
      if (!controller.signal.aborted) {
        fail("rejected");
        try { send({ type: "reply", id, error: "rejected" }); } catch { fail("unavailable"); }
      }
    } finally {
      if (incoming.get(id) === controller) incoming.delete(id);
    }
  }
  function request<T>(payload: unknown, decode: (raw: unknown) => T, call: WebCallOptions = {}): Promise<T> {
    return new Promise((resolve, reject) => {
      if (closed || !post || waiting.size >= 32 || call.signal?.aborted) {
        reject(new WebMessageError(closed ? "closed" : call.signal?.aborted ? "cancelled" : "unavailable"));
        return;
      }
      const id = crypto.randomUUID();
      function settle(value: unknown, error?: WebMessageFailure) {
        if (!waiting.delete(id)) return;
        clearTimeout(timer);
        call.signal?.removeEventListener("abort", cancel);
        if (error) {
          if (error === "cancelled" || error === "timeout") {
            try { send({ type: "cancel", id }); } catch { /* Local cancellation wins. */ }
          }
          fail(error);
          reject(new WebMessageError(error));
        } else {
          try { resolve(decode(value)); } catch {
            fail("malformed");
            reject(new WebMessageError("malformed"));
          }
        }
      }
      const cancel = () => settle(undefined, "cancelled");
      const timer = setTimeout(() => settle(undefined, "timeout"), call.timeoutMs ?? 5000);
      waiting.set(id, settle);
      call.signal?.addEventListener("abort", cancel, { once: true });
      try { send({ type: "request", id, payload }); }
      catch (e) { settle(undefined, e instanceof WebMessageError ? e.code : "malformed"); }
    });
  }
  return {
    html, request, close,
    /** Owned by createWebPage. An already used channel cannot move to another web view. */
    connect(send: (data: string) => void) {
      if (closed || post) throw new WebMessageError("closed");
      post = send;
    },
    receive,
  };
}

export type WebSource =
  | { kind: "url"; url: string; javaScript?: boolean }
  | { kind: "html"; title: string; html: string }
  | { kind: "document"; title: string; document: ReturnType<typeof createWebDocument> };
export type WebPhase = "idle" | "loading" | "ready" | "stopped" | "failed" | "disposed";
export interface WebPageState {
  phase: WebPhase;
  url: string;
  title: string;
  canGoBack: boolean;
  canGoForward: boolean;
  elapsedMs?: number;
  error?: string;
}
export interface WebPageOptions {
  session?: "isolated" | "shared";
  /** URL views only. Browser navigation still requires the host grant in nsh.json. */
  navigation?: "same-host" | "browser";
  /** Completed URL navigation or a late title correction for that visit. */
  onVisit?: (page: Readonly<WebPageState>, change: "navigation" | "title") => void;
  /** For a known, script-enabled URL only. Verify a restored document if the engine omits onLoad. */
  verifyHistory?: boolean;
  timeoutMs?: number;
  /** Providing a listener opts in to native downloads into the app's data directory. */
  onDownload?: WebViewProps["onDownload"];
  onError?: (code: string) => void;
}

const restricted = '<meta http-equiv="Content-Security-Policy" content="default-src \'none\'; img-src data:; style-src \'unsafe-inline\'; base-uri \'none\'; form-action \'none\'">';

/**
 * One native history per tab. The initial src stays constant: native callbacks
 * update state, never the source. Local documents always need a fresh view.
 */
export function createWebPage(source: WebSource, options: WebPageOptions = {}) {
  const initial = source.kind === "url" ? webAddress(source.url) : undefined;
  if (source.kind === "url" && !initial) throw Error("invalid_address");
  const browser = !!initial && options.navigation === "browser";
  const allowed = (url: URL) => browser || url.hostname === initial?.hostname;
  const channel = source.kind === "document" ? source.document : undefined;
  const state = signal<WebPageState>({
    phase: "idle", url: initial?.href ?? "", title: source.kind === "url" ? initial!.hostname : source.title,
    canGoBack: false, canGoForward: false,
  });
  let ref: WebViewRef | undefined;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let alive = true, ignoring = false, documentStarted = false, connected = false;
  let started = 0;
  let historyTimer: ReturnType<typeof setTimeout> | undefined;
  let sequence = 0;
  function cancelHistoryCheck() {
    clearTimeout(historyTimer);
    sequence++;
  }
  function set(values: Partial<WebPageState>) {
    if (!alive) return;
    const before = untracked(state);
    const next = { ...before, ...values };
    state.set(next);
    if (initial && next.phase === "ready") {
      if (before.phase !== "ready" || next.url !== before.url) options.onVisit?.(next, "navigation");
      else if (next.title !== before.title) options.onVisit?.(next, "title");
    }
  }
  function end(phase: WebPhase, error?: string) {
    if (!alive) return;
    clearTimeout(timer);
    ignoring = true;
    cancelHistoryCheck();
    channel?.close();
    set({ phase, error });
    ref?.stopLoading();
    if (error) options.onError?.(error);
  }
  function begin() {
    if (!alive) return;
    ignoring = false;
    started = performance.now();
    clearTimeout(timer);
    timer = setTimeout(() => end("failed", "timeout"), options.timeoutMs ?? 30000);
    set({ phase: "loading", elapsedMs: undefined, error: undefined });
  }
  function observe(e: WebViewNavigation) {
    if (!alive || ignoring) return false;
    if (initial && e.url && e.url !== "about:blank") {
      const url = webAddress(e.url);
      if (!url || !allowed(url)) {
        end("failed", "ERR_ACCESS_DENIED");
        return false;
      }
      // A provisional navigation may still carry the previous document's title.
      const title = !e.loading && e.title ? e.title.slice(0, 250) : url.hostname;
      set({ url: url.href, title, canGoBack: e.canGoBack, canGoForward: e.canGoForward });
    } else if (channel && e.url && e.url !== "about:blank") {
      end("failed", "untrusted");
      return false;
    }
    return true;
  }
  const props: WebViewProps = {
    src: initial?.href,
    html: source.kind === "html" ? restricted + source.html : channel?.html,
    incognito: options.session !== "shared",
    allowNavigation: initial ? [browser ? "*" : initial.hostname] : [],
    javaScriptEnabled: source.kind === "url" ? source.javaScript !== false : !!channel,
    zoomable: true,
    desktop: { allowsBackForwardNavigationGestures: true },
    ref(node) {
      if (!alive || ref === node) return;
      ref = node;
      begin();
    },
    onLoadStart(e) {
      if (!alive || ignoring) return;
      if (channel && (documentStarted || connected)) return end("failed", "untrusted");
      documentStarted = true;
      begin();
      observe(e);
    },
    onNavigationStateChange(e) {
      if (!observe(e)) return;
      // Same-document traversal and restored pages may not emit a new load event.
      if (initial && !e.loading && e.url && e.url !== "about:blank" && state().phase === "loading") {
        clearTimeout(timer);
        cancelHistoryCheck();
        set({ phase: "ready", elapsedMs: Math.round(performance.now() - started) });
      }
    },
    onLoad(e) {
      if (!observe(e)) return;
      clearTimeout(timer);
      cancelHistoryCheck();
      if (channel && !connected) {
        try {
          channel.connect(data => ref!.postMessage(data));
          connected = true;
        } catch { return end("failed", "untrusted"); }
      }
      set({ phase: "ready", elapsedMs: Math.round(performance.now() - started) });
      if (browser && !e.title && props.javaScriptEnabled) void readTitle(sequence, state().url);
    },
    onError(e) {
      if (!ignoring) end("failed", e.code ?? "load_error");
    },
    ...(channel ? { onMessage: (event: { data: string }) => {
      if (alive && !ignoring && connected) void channel.receive(event.data);
    } } : {}),
    ...(options.onDownload && initial ? { onDownload: event => {
      if (alive) options.onDownload?.(event);
    } } : {}),
  };
  // WKWebView can deliver onLoad before it publishes a title. Only request display
  // metadata, never install a bridge or treat the returned text as authority.
  async function readTitle(ticket: number, url: string) {
    try {
      if (!ref || !await WebView.evaluateAvailable() || !alive || ticket !== sequence) return;
      const { value } = await ref.evaluate("[location.href,document.title.slice(0,250)]", { timeout: 1500 });
      if (!alive || ticket !== sequence || state().phase !== "ready" || state().url !== url) return;
      if (Array.isArray(value) && value[0] === url && typeof value[1] === "string" && value[1].trim()) {
        set({ title: value[1].slice(0, 250) });
      }
    } catch { /* The hostname remains usable when the platform cannot read the document. */ }
  }
  // WKWebView can restore the document and history while retaining a loading
  // event. Never send application data, and never infer success from a timer.
  async function checkHistory(ticket: number, previous: string, retry: boolean) {
    const pending = () => alive && ticket === sequence && state().phase === "loading";
    if (!pending() || !ref) return;
    const target = state().url;
    if (target !== previous && webAddress(target)?.origin === initial?.origin) {
      try {
        const { value } = await ref.evaluate("[location.href,document.readyState,document.title]", { timeout: 1500 });
        if (!pending() || target !== state().url) return;
        if (Array.isArray(value) && value[0] === target && value[1] === "complete" && typeof value[2] === "string") {
          clearTimeout(timer);
          cancelHistoryCheck();
          set({ phase: "ready", title: value[2].slice(0, 250) || initial!.hostname,
            elapsedMs: Math.round(performance.now() - started) });
          return;
        }
      } catch { /* Unsupported or blocked evaluation leaves the native events and timeout in control. */ }
    }
    if (pending() && retry) historyTimer = setTimeout(() => void checkHistory(ticket, previous, false), 4000);
  }
  function command(action: "reload" | "goBack" | "goForward") {
    if (!alive || !ref || !initial) return false;
    if ((action === "goBack" && !state().canGoBack) || (action === "goForward" && !state().canGoForward)) return false;
    cancelHistoryCheck();
    const previous = state().url;
    const ticket = sequence;
    begin();
    if (action !== "reload" && options.verifyHistory && props.javaScriptEnabled) {
      historyTimer = setTimeout(() => void checkHistory(ticket, previous, true), 1000);
    }
    ref[action]();
    return true;
  }
  return {
    state, props, source,
    native: () => ref,
    load(input: string) {
      const url = webAddress(input);
      if (!alive || !ref || !initial || !url || !allowed(url)) return false;
      if (state().url === url.href && state().phase === "loading") return true;
      cancelHistoryCheck();
      begin();
      set({ url: url.href, title: url.hostname });
      ref.load({ src: url.href });
      return true;
    },
    back: () => command("goBack"),
    forward: () => command("goForward"),
    reload: () => command("reload"),
    stop() { if (alive && state().phase === "loading") end("stopped"); },
    dispose() {
      if (!alive) return;
      end("disposed");
      alive = false;
      ref = undefined;
    },
  };
}
export type WebPage = ReturnType<typeof createWebPage>;
