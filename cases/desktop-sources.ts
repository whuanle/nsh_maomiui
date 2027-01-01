import { network, signal, Storage } from "nsh";
import type { DesktopSource } from "maomi-ui-designs/desktop";

export function simulatedDevice(t: (zh: string, en: string) => string) {
  const offline = signal(false);
  const stalled = signal(false);
  const alert = signal(false);
  const fail = signal(false);
  const typing = signal(false);
  const check = () => { if (offline()) throw Error("Offline"); };
  const source: DesktopSource = {
    get name() { return t("工位 01", "Station 01"); }, kind: "simulation",
    async open() {
      check();
      return {
        async read() {
          check();
          if (stalled()) return null;
          return {
            latencyMs: alert() ? 680 : 36, typing: typing(),
            detail: t("演示链路", "Simulated link"),
            incoming: { id: "welcome", text: t("已接入工位 01，等待指令。", "Connected to station 01.") },
          };
        },
        async send({ text }) {
          check();
          if (fail()) throw Error("Delivery rejected");
          return t("工位回执 · ", "Station acknowledgement · ") + text;
        },
      };
    },
  };
  return { source, offline, stalled, alert, fail, typing };
}

// Local telemetry is real, but the measured endpoint is the app's own storage.
// No network or device permissions are necessary.
export function localDevice(t: (zh: string, en: string) => string): DesktopSource {
  async function roundTrip(value: string, signal: AbortSignal) {
    if (signal.aborted) throw Error("Disconnected");
    const key = "maomi.desktop.loop." + Date.now() + "." + Math.random().toString(36).slice(2);
    const start = Date.now();
    await Storage.setItem(key, value);
    try {
      if (await Storage.getItem(key) !== value) throw Error("Verification failed");
      return Date.now() - start;
    } finally { await Storage.removeItem(key); }
  }
  return {
    get name() { return t("本机存储回环", "Local storage loopback"); }, kind: "local",
    async open() {
      return {
        async read(signal) {
          const latencyMs = await roundTrip("probe", signal);
          const route = network();
          return { latencyMs, detail: t("系统网络 ", "System network ") + route.kind
            + (route.online ? t(" · 可用", " · available") : t(" · 离线", " · offline")) };
        },
        async send({ text }, signal) {
          await roundTrip(text, signal);
          return t("本机已校验 · ", "Verified locally · ") + text;
        },
      };
    },
  };
}

function trustedOrigin(base: string) {
  const url = new URL(base);
  if (url.origin !== base || (url.protocol !== "https:" &&
    !(url.protocol === "http:" && url.hostname === "127.0.0.1"))) throw Error("Expected an HTTPS origin or local test server");
  return url;
}

/** An app explicitly supplies a trusted service. Nothing connects on mount. */
export function httpDesktopSource(base: string): DesktopSource {
  const url = trustedOrigin(base);
  async function call(path: string, signal: AbortSignal, body?: string) {
    const response = await fetch(base + path, { method: body ? "POST" : "GET", signal, body,
      headers: body ? { "Content-Type": "application/json" } : undefined, redirect: "error", credentials: "omit" });
    if (!response.ok) throw Error("Service unavailable");
    return await response.json() as { id?: unknown; text?: unknown; typing?: unknown; reply?: unknown };
  }
  return {
    name: url.host, kind: "service",
    async open() {
      return {
        async read(signal) {
          const start = Date.now();
          const data = await call("/status", signal);
          return {
            latencyMs: Date.now() - start, detail: url.host, typing: data.typing === true,
            incoming: typeof data.id === "string" && typeof data.text === "string"
              ? { id: data.id, text: data.text.slice(0, 500) } : undefined,
          };
        },
        async send(message, signal) {
          const result = await call("/messages", signal, JSON.stringify(message));
          if (result.id !== message.id) throw Error("Unconfirmed message");
          if (typeof result.reply === "string") return result.reply.slice(0, 500);
        },
      };
    },
  };
}

export type DesktopRevision = { text: string; revision: string };
export interface DesktopNotebook {
  name: string;
  load(note: string, signal: AbortSignal): Promise<DesktopRevision>;
  /** Return the current server revision on a conflict. Never silently overwrite a third revision. */
  write(note: string, text: string, expected: string, signal: AbortSignal): Promise<DesktopRevision>;
}

/** Explicit remote notebook, never initialized with the user's local notes. */
export function httpDesktopNotebook(base: string): DesktopNotebook {
  const url = trustedOrigin(base);
  async function request(note: string, lifetime: AbortSignal, change?: { text: string; expected: string }) {
    if (lifetime.aborted) throw Error("Closed");
    const controller = new AbortController();
    const cancel = () => controller.abort();
    const timeout = setTimeout(cancel, 5000);
    lifetime.addEventListener("abort", cancel);
    try {
      const response = await fetch(base + "/notes/" + encodeURIComponent(note), {
        signal: controller.signal, method: change ? "PUT" : "GET", credentials: "omit", redirect: "error",
        headers: change ? { "Content-Type": "application/json", "If-Match": change.expected } : undefined,
        body: change ? JSON.stringify({ text: change.text }) : undefined,
      });
      if (!response.ok && !(change && response.status === 412)) throw Error("Notebook unavailable");
      const revision = response.headers.get("ETag");
      const { text } = await response.json() as { text: unknown };
      if (!revision || !/^"[^"\r\n]+"$/.test(revision) || typeof text !== "string" || text.length > 4000) {
        throw Error("Invalid revision");
      }
      return { text, revision };
    } finally {
      clearTimeout(timeout);
      lifetime.removeEventListener("abort", cancel);
    }
  }
  return {
    name: url.host,
    load: (note, signal) => request(note, signal),
    write: (note, text, expected, signal) => request(note, signal, { text, expected }),
  };
}
