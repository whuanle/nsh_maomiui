import { batch, signal } from "nsh";
import { createWebPage, webAddress, type WebPage, type WebPageOptions, type WebSource } from "./index";

export type WebSearch = (terms: string) => string;

/** Only plain text is eligible for search. Never forward a rejected URL to a search provider. */
export function resolveWebInput(input: string, search?: WebSearch): URL | undefined {
  const text = input.trim();
  if (!text || text.length > 4096 || /[\\\u0000-\u001f\u007f]/.test(text)) return;
  // URL parsers turn bare numbers (e.g. a year) into IPv4 addresses.
  const url = /^\d+$/.test(text) ? undefined : webAddress(text);
  if (url) return url;
  if (!search || /^(?:[a-z][a-z\d+.\-]*:|[/.~])|:\/\/|@|^\S+\.\S+$/i.test(text)) return;
  return webAddress(search(text));
}

type LocalSource = Exclude<WebSource, { kind: "url" }>;
export interface BrowserTab {
  readonly id: number;
  readonly page?: WebPage;
  /** A native start surface can sit before a site's first entry or after an explicit Home action. */
  readonly start?: "first" | "home";
  readonly local?: () => LocalSource;
}

export interface BrowserVisit {
  url: string;
  title: string;
  time: number;
}
export interface BrowserOptions {
  /** Optional resource budget for embedded apps. By default tabs have no fixed cap. */
  maxTabs?: number;
  search?: WebSearch;
  session?: WebPageOptions["session"];
  timeoutMs?: number;
  /** Enable the optional read-only restoration check only for known sites. */
  verifyHistory?: (address: URL) => boolean;
}

/**
 * A browser owns its pages. Tab ids survive navigation and content replacement.
 * Keep one BrowserViewport mounted and call dispose when the owner goes away.
 */
export function createBrowser(options: BrowserOptions = {}) {
  const limit = options.maxTabs ?? Infinity;
  if (limit !== Infinity && (!Number.isSafeInteger(limit) || limit < 1)) throw new RangeError("maxTabs must be a positive integer");
  let next = 1;
  let alive = true;
  const initial: BrowserTab = { id: next, start: "first" };
  const tabs = signal<readonly BrowserTab[]>([initial]);
  const selected = signal(initial);
  const visits = signal<readonly BrowserVisit[]>([]);
  const closed = signal<readonly { url: string; javaScript: boolean }[]>([]);
  const draft = signal<string>();
  const page = () => selected().start ? undefined : selected().page;
  const state = () => page()?.state();
  const address = () => draft() ?? state()?.url ?? "";
  const canAdd = () => alive && tabs().length < limit;
  const canBack = () => selected().start === "home" || page()?.source.kind === "url";
  const canForward = () => selected().start === "first" ? !!selected().page : !!state()?.canGoForward;

  function remote(url: URL, javaScript = true) {
    return createWebPage({ kind: "url", url: url.href, javaScript }, {
      navigation: "browser", session: options.session, timeoutMs: options.timeoutMs,
      verifyHistory: options.verifyHistory?.(url),
      onVisit({ title, url }, change) {
        if (!alive) return;
        visits.update(list => change === "title"
          ? list.map(item => item.url === url ? { ...item, title } : item)
          : [{ title, url, time: Date.now() }, ...list.filter(item => item.url !== url)].slice(0, 100));
      },
    });
  }
  function activate(tab: BrowserTab) {
    draft.set(undefined);
    selected.set(tab);
  }
  function select(id: number) {
    const target = tabs().find(item => item.id === id);
    if (!alive || !target) return false;
    batch(() => activate(target));
    return true;
  }
  function add(content: Omit<BrowserTab, "id">) {
    const item = { ...content, id: ++next };
    batch(() => {
      tabs.update(items => [...items, item]);
      activate(item);
    });
    return true;
  }
  function replace(content: Omit<BrowserTab, "id">) {
    const old = selected();
    const item = { ...content, id: old.id };
    batch(() => {
      tabs.update(items => items.map(tab => tab === old ? item : tab));
      activate(item);
      if (old.page !== item.page) old.page?.dispose();
    });
    return true;
  }
  function close(id = selected().id) {
    const list = tabs();
    const index = list.findIndex(tab => tab.id === id);
    if (!alive || index < 0) return false;
    const target = list[index];
    const rest = list.filter(tab => tab !== target);
    const url = target.page?.state().url;
    batch(() => {
      if (url) {
        const entry = { url, javaScript: target.page?.props.javaScriptEnabled !== false };
        closed.update(items => [entry, ...items].slice(0, 10));
      }
      if (!rest.length) rest.push({ id: ++next, start: "first" });
      if (target === selected()) activate(rest[Math.min(index, rest.length - 1)]);
      tabs.set(rest);
      target.page?.dispose();
    });
    return true;
  }
  function navigate(input: string, newTab = false) {
    const url = resolveWebInput(input, options.search);
    if (!url || !alive) return false;
    const tab = selected();
    // A local document is never repurposed as a navigable view, even if it has no channel.
    if (newTab || tab.local) return canAdd() && add({ page: remote(url) });
    if (tab.page && tab.start !== "first" && tab.page.load(url.href)) {
      if (tab.start) replace({ page: tab.page });
      draft.set(undefined);
      return true;
    }
    return replace({ page: remote(url, tab.page?.props.javaScriptEnabled) });
  }
  function reopen() {
    const [entry, ...rest] = closed();
    if (!entry || !canAdd()) return false;
    const url = webAddress(entry.url);
    if (!url) return false;
    add({ page: remote(url, entry.javaScript) });
    closed.set(rest);
    return true;
  }
  function reload() {
    if (!alive) return false;
    draft.set(undefined);
    const current = page();
    if (!current) return false;
    const local = selected().local;
    if (local) return replace({ page: createWebPage(local()), local });
    if (current.state().phase === "ready" && current.reload()) return true;
    return navigate(current.state().url);
  }
  function back() {
    if (!alive || !canBack()) return false;
    draft.set(undefined);
    if (selected().start === "home") return replace({ page: selected().page });
    if (state()?.canGoBack) return page()!.back();
    return replace({ page: page(), start: "first" });
  }
  function forward() {
    if (!alive || !canForward()) return false;
    draft.set(undefined);
    if (selected().start === "first") return replace({ page: selected().page });
    return page()!.forward();
  }
  function home() {
    if (!alive) return false;
    draft.set(undefined);
    if (selected().start) return true;
    if (selected().local) return canAdd() && add({ start: "first" });
    return replace({ page: page(), start: "home" });
  }
  function setJavaScript(enabled: boolean) {
    const url = webAddress(state()?.url ?? "");
    if (!alive || !url || !page()) return false;
    if (page()!.props.javaScriptEnabled === enabled) return true;
    return replace({ page: remote(url, enabled) });
  }
  return {
    tabs: () => tabs(), selected: () => selected(), page, state, address,
    editing: () => draft() !== undefined, edit: draft.set, resetAddress: () => draft.set(undefined),
    canAdd, canBack, canForward, canReopen: () => canAdd() && closed().length > 0,
    newTab: () => canAdd() && add({ start: "first" }),
    openLocal: (create: () => LocalSource) => canAdd() && add({ local: create, page: createWebPage(create()) }),
    select, close, reopen, navigate, back, forward, home, reload, setJavaScript,
    history: () => visits(),
    clearHistory() { visits.set([]); closed.set([]); },
    dispose() {
      if (!alive) return;
      alive = false;
      for (const tab of tabs()) tab.page?.dispose();
      tabs.set([]);
      visits.set([]);
      closed.set([]);
    },
  };
}
export type BrowserController = ReturnType<typeof createBrowser>;
