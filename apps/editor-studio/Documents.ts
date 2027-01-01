import { readFile, writeFile } from "fs/promises";
import { batch, cleanup, keymap, signal } from "nsh";
import { AlertDialog } from "nsh/base";
import { FileDialog } from "nsh/desktop";
import { useI18n } from "maomi-ui";
import { createEditorDocument, EditorFileError, type EditorFiles } from "maomi-ui-editor";
import { NoteImage } from "./Note";
import { createNoteSession, serializeNote, type RichEditorSession } from "maomi-ui-editor/rich";

export type Translate = (zh: string, en: string) => string;
export type Mode = "edit" | "read" | "split" | "diff";
export type Extension = "ts" | "md" | "maomi" | "html" | "txt";
export interface Sample {
  id: string;
  name: string;
  mode: Mode;
  content: () => string | Promise<string>;
  original?: string;
}

export interface StudioFiles extends EditorFiles {
  open(): Promise<string | null>;
  save(name: string, path?: string): Promise<string | null>;
}

const notePath = (path: string) => /\.maomi$/i.test(path);
export const markdown = (path: string) => /\.(md|markdown)$/i.test(path);
export const html = (path: string) => /\.html?$/i.test(path);
export const readable = (path: string) => markdown(path) || html(path);
const desktop: StudioFiles = {
  read: path => readFile(path),
  write: (path, bytes) => writeFile(path, bytes),
  open: () => FileDialog.openFile(),
  save: (fileName, path) => FileDialog.saveFile({
    fileName, directory: path?.slice(0, Math.max(path.lastIndexOf("/"), path.lastIndexOf("\\")) + 1) || undefined,
    filters: notePath(fileName) ? [{ name: "Maomi", extensions: ["maomi"] }] : undefined,
  }),
};

function loadDocument(name: string, source?: { path: string; bytes: Uint8Array }, sample?: Sample, seed?: string) {
  const imageWidth = signal(640);
  let session: RichEditorSession | undefined;
  const doc = createEditorDocument(source, raw => {
    if (!notePath(name)) return seed ?? raw;
    session = createNoteSession(source ? raw : seed, {
      renderImage: view => NoteImage({ view, get maxWidth() { return imageWidth(); } }),
    });
    return serializeNote(session);
  });
  const rich = session;
  const changed = signal(false);
  // Keep the hot typing path independent of image size. Only serialize on review, save or close.
  const flush = () => {
    if (rich && changed()) { doc.text.set(serializeNote(rich)); changed.set(false); }
  };
  const mode = signal<Mode>(sample?.mode ?? "edit");
  const label = () => doc.path()?.split(/[\\/]/).pop() ?? name;
  return {
    doc, rich, imageWidth, changed, flush, name: label, mode, composing: signal(false), writable: false,
    dirty: () => changed() || doc.dirty(),
    sample: () => doc.path() ? undefined : sample,
    before: () => !doc.path() && sample?.original !== undefined ? sample.original : doc.before(),
    position: signal("1 : 1"), previewY: 0, find: undefined as (() => void) | undefined,
    focus: undefined as (() => void) | undefined,
  };
}
export type DocumentState = ReturnType<typeof loadDocument>;

export interface StudioOptions {
  files?: StudioFiles;
  onGuard?: (guard: () => Promise<boolean>) => void;
  multiple?: boolean;
  initial?: Sample;
}

export function useDocuments(options: StudioOptions) {
  const i18n = useI18n();
  const t: Translate = (zh, en) => i18n.locale().startsWith("zh") ? zh : en;
  const files = options.files ?? desktop;
  const initial = options.initial ? null : loadDocument("Untitled.ts");
  const documents = signal<DocumentState[]>(initial ? [initial] : []);
  const current = signal<DocumentState | null>(initial);
  const feedback = signal("");
  const error = signal("");
  const busy = signal(false);
  const guide = signal(false);
  const reference = signal(false);
  const blocked = () => busy() || !!current()?.composing();
  let mounted = true;
  cleanup(() => { mounted = false; });

  function explain(e: unknown) {
    if (e instanceof EditorFileError) {
      switch (e.reason) {
        case "conflict": return t("磁盘版本已更改，请另存为副本", "File changed on disk. Save as a copy.");
        case "encoding": return t("仅支持 UTF-8 文本", "Only UTF-8 text is supported");
        case "mixedEndings": return t("请先统一换行符为 LF 或 CRLF", "Use consistent LF or CRLF line breaks");
        case "tooLarge": return t("文件超出 8 MiB，请缩小图片或拆分文档", "Over 8 MiB. Resize images or split the document.");
        case "verification": return t("写后核对失败，请另存副本", "Verification failed. Save as a copy.");
      }
    }
    const code = (e as { code?: string })?.code;
    return t("操作失败，草稿已保留。检查文件格式和权限，或另存为副本。", "Draft kept. Check format and permissions or save a copy.")
      + (code ? " (" + code + ")" : "");
  }

  async function perform(action: () => Promise<boolean>) {
    if (blocked() || !mounted) return false;
    busy.set(true);
    error.set("");
    feedback.set("");
    try { return await action(); }
    catch (e) { if (mounted) error.set(explain(e)); return false; }
    finally { if (mounted) busy.set(false); }
  }

  function activate(state: DocumentState | null) {
    guide.set(false);
    reference.set(false);
    feedback.set("");
    error.set("");
    current.set(state);
  }
  function add(state: DocumentState) {
    batch(() => {
      documents.set(options.multiple ? [...documents(), state] : [state]);
      activate(state);
    });
    return true;
  }
  function select(state: DocumentState) {
    if (!blocked()) activate(state);
  }

  async function save(copy = false) {
    const state = current();
    if (!state) return false;
    // An Open dialog grants read access only. The first save requests write access.
    const target = copy || !state.writable ? await files.save(state.name(), state.doc.path()) : state.doc.path();
    if (!target || !mounted) return false;
    if (notePath(target) !== !!state.rich) {
      error.set(t("仅图文笔记使用 .maomi 后缀", "Use .maomi only for rich notes"));
      return false;
    }
    if (documents().some(item => item !== state && item.doc.path() === target)) {
      error.set(t("目标文件已在编辑器中打开，请另选位置", "This file is open in another tab. Choose a different path."));
      return false;
    }
    state.flush();
    const clean = await state.doc.save(files, target);
    if (!mounted) return false;
    state.writable = true;
    state.flush();
    if (state.mode() === "diff" || !readable(target)) state.mode.set("edit");
    if (!clean || state.dirty()) return false;
    feedback.set(t("已保存并核对", "Saved and verified"));
    return true;
  }

  async function confirmClose() {
    const state = current();
    if (!state) return true;
    try {
      state.flush();
      if (!state.dirty()) return true;
    } catch { /* Allow discarding even a draft that cannot be serialized. */ }
    const { action } = await AlertDialog.show({
      title: t("保存更改？", "Save changes?"), description: state.doc.path() ?? state.name(), closeOnEscape: true,
      actions: [
        { id: "cancel", label: t("取消", "Cancel"), role: "cancel" },
        { id: "discard", label: t("放弃", "Discard"), role: "destructive" },
        { id: "save", label: t("保存", "Save"), role: "default" },
      ],
    });
    return mounted && (action === "discard" || (action === "save" && await save()));
  }
  options.onGuard?.(() => perform(async () => {
    // Don't remove a draft if a later confirmation cancels the entire quit.
    for (const item of [current(), ...documents().filter(item => item !== current())]) {
      if (!item?.dirty()) continue;
      activate(item);
      if (!await confirmClose()) return false;
    }
    return true;
  }));

  const close = () => perform(async () => {
    const state = current();
    if (!state || !await confirmClose() || !mounted) return false;
    const index = documents().indexOf(state);
    const rest = documents().filter(item => item !== state);
    batch(() => {
      activate(rest[index] ?? rest.at(-1) ?? null);
      documents.set(rest);
    });
    return true;
  });
  const create = (ext: Extension) => perform(async () => {
    if ((!options.multiple && !await confirmClose()) || !mounted) return false;
    let name = "Untitled." + ext;
    for (let n = 2; options.multiple && documents().some(item => item.name() === name); n++) {
      name = "Untitled-" + n + "." + ext;
    }
    return add(loadDocument(name));
  });
  const open = () => perform(async () => {
    if ((!options.multiple && !await confirmClose()) || !mounted) return false;
    const path = await files.open();
    if (!path || !mounted) return false;
    const existing = options.multiple && documents().find(item => item.doc.path() === path);
    if (existing) { activate(existing); return true; }
    const bytes = await files.read(path);
    if (!mounted) return false;
    add(loadDocument(path.split(/[\\/]/).pop()!, { path, bytes }));
    feedback.set((bytes.length / 1024).toFixed(1) + " KiB");
    return true;
  });
  const sample = (item: Sample) => perform(async () => {
    const existing = documents().find(state => state.sample()?.id === item.id);
    if (existing) { activate(existing); return true; }
    const seed = await item.content();
    return mounted && add(loadDocument(item.name, undefined, item, seed));
  });

  function switchTo(mode: Mode) {
    const state = current();
    if (blocked() || !state) return;
    try {
      if (mode === "diff") state.flush();
      reference.set(false);
      state.mode.set(mode);
      if (mode === "edit" || mode === "split") state.focus?.();
    } catch (e) { error.set(explain(e)); }
  }
  const write = (copy = false) => perform(() => save(copy));
  cleanup(keymap.bind({
    "mod+s": () => { if (!guide() && !reference()) void write(); },
    "mod+shift+s": () => { if (!guide() && !reference()) void write(true); },
    "mod+o": () => void open(),
    "mod+f": () => {
      if (blocked() || reference() || guide()) return;
      if (current()?.mode() === "diff" || current()?.mode() === "read") current()?.mode.set("edit");
      current()?.find?.();
    },
  }));
  if (options.multiple) cleanup(keymap.bind({
    "mod+n": () => void create("ts"),
    "mod+w": () => { if (reference()) reference.set(false); else if (guide()) guide.set(false); else void close(); },
  }));
  if (options.initial) void sample(options.initial);
  return { t, documents, current, feedback, error, busy, blocked, reference, guide, select, close, create, open, sample, switchTo, write };
}
export type Documents = ReturnType<typeof useDocuments>;
