import { signal } from "nsh";
import { usePersistentState } from "maomi-ui";
import { webAddress } from "maomi-ui-webview";

export interface Bookmark {
  title: string;
  url: string;
}

interface Library {
  links: Bookmark[];
  notes: string[];
}

const initial: Library = {
  links: [
    { title: "Maomi UI", url: "https://github.com/whuanle/nsh_maomiui" },
    { title: "Native Shell", url: "https://nsh.dev/" },
    { title: "MDN Web 文档", url: "https://developer.mozilla.org/zh-CN/" },
  ],
  notes: [],
};

function valid(data: unknown) {
  const value = data as Partial<Library> | null;
  return !!value && Array.isArray(value.links) && value.links.length <= 100 &&
    value.links.every(link => typeof link?.title === "string" && link.title.length <= 80 &&
      typeof link.url === "string" && webAddress(link.url)?.href === link.url) &&
    Array.isArray(value.notes) && value.notes.length <= 100 &&
    value.notes.every(note => typeof note === "string" && note.length > 0 && note.length <= 300);
}

export function useLibrary() {
  const store = usePersistentState("browser.reading", initial, { validate: valid, debounce: 0 });
  const undo = signal<Library | undefined>(undefined);
  const editable = () => store.ready() && (!store.error() || store.dirty());
  function change(next: Library, removing = false) {
    if (!editable()) return false;
    undo.set(removing ? store.value() : undefined);
    store.set(next);
    return true;
  }
  function add(title: string, raw: string) {
    const url = webAddress(raw);
    if (!url) return "请输入有效网址，不要包含账号或密码。";
    const current = store.value();
    const links = current.links.filter(item => item.url !== url.href);
    if (links.length >= 100) return "最多收藏 100 页，请先移除一项。";
    const entry = { title: title.trim().slice(0, 80) || url.hostname, url: url.href };
    return change({ ...current, links: [entry, ...links] }) ? "" : "收藏夹暂时不可写。";
  }
  function note(raw: string) {
    const text = raw.trim();
    if (!text || text.length > 300) return false;
    const current = store.value();
    const notes = current.notes.filter(item => item !== text);
    return notes.length < 100 && change({ ...current, notes: [text, ...notes] });
  }
  function remove(target: Bookmark | string) {
    const { links, notes } = store.value();
    change({ links: links.filter(item => item !== target), notes: notes.filter(item => item !== target) }, true);
  }
  function restore() {
    const previous = undo();
    if (previous) change(previous);
  }
  return { store, undo, editable, add, note, remove, restore };
}
