import { cleanup, effect, keymap, openUrl, Picker, platform, signal } from "nsh";
import { type FocusManager, usePersistentState } from "maomi-ui";
import { webAddress } from "maomi-ui-webview";
import { createBrowser, resolveWebInput } from "maomi-ui-webview/browser";
import { useLibrary } from "./Library";
import { readingPage } from "./Start";

export type PanelName = "favorites" | "history" | "menu" | "settings";
const search = (terms: string) => "https://www.bing.com/search?q=" + encodeURIComponent(terms);
const defaults = { vertical: false, bar: true, shortcuts: true, sunset: false };
type Preference = keyof typeof defaults;

export function useSession() {
  const browser = createBrowser({ search, verifyHistory: url => url.origin === "https://docs.python.org" });
  const library = useLibrary();
  const settings = usePersistentState("browser.appearance", defaults, {
    validate: value => !!value && Object.keys(defaults).every(k => typeof (value as typeof defaults)[k as Preference] === "boolean"),
  });
  const preferences = settings.value;
  function toggle(key: Preference) {
    settings.update(prev => ({ ...prev, [key]: !prev[key] }));
  }
  const panel = signal<PanelName>();
  const form = signal<"list" | "add" | "shortcut">("list");
  const external = signal("");
  const message = signal("");
  const note = signal("");
  const queries = signal<Record<number, string>>({});
  let focus: FocusManager | undefined;
  let alive = true;
  const full = () => message.set("无法打开新标签页，请关闭一个后重试。");
  const current = () => {
    const state = browser.state();
    if (!state?.url) return;
    return library.store.value().links.find(link => link.url === state.url) ?? { title: state.title, url: state.url };
  };
  function dismiss() {
    panel.set(undefined);
    external.set("");
    message.set("");
  }
  function show(name: PanelName) {
    const open = panel() !== name;
    dismiss();
    form.set("list");
    if (open) panel.set(name);
  }
  function bookmark(shortcut = false) {
    dismiss();
    form.set(shortcut ? "shortcut" : "add");
    panel.set("favorites");
  }
  function select(id: number) {
    dismiss();
    browser.select(id);
  }
  function close(id = browser.selected().id) {
    dismiss();
    const remaining = { ...queries() };
    delete remaining[id];
    queries.set(remaining);
    browser.close(id);
  }
  function add() {
    dismiss();
    if (!browser.newTab()) return full();
    focus?.focus("url");
  }
  function reopen() {
    dismiss();
    if (!browser.reopen() && !browser.canAdd()) full();
  }
  function home() {
    dismiss();
    if (!browser.home()) full();
  }
  function submit(input: string) {
    dismiss();
    const url = resolveWebInput(input, search);
    if (!url) {
      message.set("请输入搜索词或有效的 HTTP(S) 网址，网址中不能包含账号密码。");
      return;
    }
    if (!browser.navigate(url.href)) full();
  }
  function openBookmark(url: string) {
    const tab = browser.tabs().find(item => !item.start && item.page?.state().url === url);
    if (tab) select(tab.id);
    else submit(url);
  }
  const reading = readingPage(async value => library.note(value) && library.store.flush());
  function openNotes() {
    dismiss();
    const tab = browser.tabs().find(item => item.page?.source.kind === "document");
    if (tab) return select(tab.id);
    note.set("");
    if (!browser.openLocal(() => ({
      kind: "document", title: reading.title, document: reading.create(note.set),
    }))) full();
  }
  async function focusNote() {
    const page = browser.page();
    const source = page?.source;
    if (source?.kind !== "document") return;
    try {
      await reading.focus(source.document);
      if (browser.page() === page) note.set("可在输入框中写下摘录");
    } catch {
      if (browser.page() === page) note.set("页面没有响应，请重试。");
    }
  }
  async function openFile() {
    dismiss();
    if (!browser.canAdd()) return full();
    try {
      const [item] = await Picker.pickFiles({ filters: [{ name: "HTML", extensions: ["html", "htm"] }], maxSize: 1024 * 1024 });
      if (!item || !alive) return;
      if (!item.file || !/\.html?$/i.test(item.name) || item.file.size > 1024 * 1024) {
        message.set("请选择不超过 1 MB 的 HTML 文件。");
        return;
      }
      const html = new TextDecoder("utf-8", { fatal: true }).decode(await item.file.arrayBuffer());
      if (alive && !browser.openLocal(() => ({ kind: "html", title: item.name, html }))) full();
    } catch { if (alive) message.set("无法读取文件，请检查选择权限和 UTF-8 编码。"); }
  }
  function confirmExternal() {
    const target = webAddress(browser.address());
    dismiss();
    if (target) external.set(target.href);
    else message.set("请先输入有效的网页地址。");
  }
  async function leave() {
    const target = external();
    external.set("");
    if (!target) return;
    try {
      if (!(await openUrl(target)).opened) throw Error();
    } catch { if (alive) message.set("系统无法打开该网址，请检查浏览器和应用权限。"); }
  }
  function refresh() {
    dismiss();
    if (!browser.page()) editQuery("");
    else if (browser.state()?.phase === "loading") browser.page()?.stop();
    else { note.set(""); browser.reload(); }
  }
  function editQuery(value: string) {
    queries.update(prev => ({ ...prev, [browser.selected().id]: value }));
  }
  function move(delta: number) {
    const tabs = browser.tabs();
    select(tabs[(tabs.indexOf(browser.selected()) + tabs.length + delta) % tabs.length].id);
  }
  function escape() {
    if (external() || panel() || message()) dismiss();
    else if (browser.editing()) browser.resetAddress();
    else browser.page()?.stop();
  }
  const historyKey = platform.os === "macos" ? "mod+y" : "ctrl+h";
  effect(() => {
    cleanup(keymap.bind(external() ? { escape } : {
      escape, "mod+l": () => { dismiss(); focus?.focus("url"); },
      "mod+t": add, "mod+w": () => close(), "mod+shift+t": reopen,
      "mod+r": refresh, "mod+d": () => bookmark(), "mod+o": () => void openFile(),
      "mod+shift+b": () => toggle("bar"), [historyKey]: () => show("history"),
      "ctrl+tab": () => move(1), "ctrl+shift+tab": () => move(-1),
      "alt+left": () => { dismiss(); browser.back(); }, "alt+right": () => { dismiss(); browser.forward(); },
    }, { when: "always" }));
  });
  cleanup(() => { alive = false; browser.dispose(); });
  return {
    browser, library, form, panel, message, external, note, preferences, toggle, current, show, dismiss, bookmark, historyKey,
    select, close, add, reopen, home, submit, refresh, openBookmark, openNotes, openFile, focusNote, confirmExternal, leave,
    query: () => queries()[browser.selected().id] ?? "", editQuery, managerRef: (manager: FocusManager) => { focus = manager; },
  };
}
export type Session = ReturnType<typeof useSession>;
