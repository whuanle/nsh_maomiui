import { withComponentStyles } from "maomi-ui";
import { cleanup, signal, type JSX } from "nsh";
import { useToolFactory, type EditorToolbarOptions } from "./commands";
import {
  RichEditor as NativeRichEditor, createRichEditor, RichImage, search, StarterKit, TableKit,
  toggleMark, toggleList, toggleNode, insertTable, addRowAfter, addColumnAfter, toggleHeaderRow, deleteRow, deleteColumn,
  type RichCommand, type RichEditorSession, type RichNodeJSON, type RichNodeViewProps,
} from "nsh/base";

export { createRichEditor, RichEditorPlugin, RichEditorSession, RichExtension, RichSchema, StarterKit, TableKit } from "nsh/base";

export const RichEditor = withComponentStyles("RichEditor", NativeRichEditor, "classes");
export type {
  RichEditorProps, RichEditorRef, RichEditorOptions, RichEditorChange, RichEditorSelection,
  RichEditorStateJSON, RichNodeJSON, RichNodeViewProps, RichSchemaSpec, RichPluginSpec,
} from "nsh/base";

export {
  addColumnAfter, addRowAfter, deleteColumn, deleteRow, insertTable, toggleHeaderRow,
  findNext, findPrev, replaceAll, replaceNext, setSearchState,
  setLink, toggleList, toggleMark, toggleNode, unsetLink, type RichCommand,
} from "nsh/base";

/** One revision subscription serves every command. The caller retains ownership of the session. */
export function useRichEditorToolbar(editor: RichEditorSession, options: EditorToolbarOptions = {}) {
  const revision = signal(editor.revision);
  cleanup(editor.on("revision", () => revision.set(editor.revision)));
  function current() { revision(); return editor; }
  const active = (name: string, attrs?: Record<string, unknown>) => current().isActive(name, attrs);
  const { command, label } = useToolFactory(current, {
    ...options, disabled: () => !!options.disabled?.() || current().composing || !editor.isEditable,
  });
  function tool(id: string, zh: string, en: string, action: RichCommand, mark?: string) {
    return command({
      id, label: label(zh, en),
      checked: mark ? () => active(mark) : undefined,
      canExecute: session => {
        // A custom schema may omit marks, list nodes or the entire table extension.
        try { return session.can(action); }
        catch (error) { if (error instanceof TypeError) return false; throw error; }
      },
      execute: session => session.run(action),
    });
  }
  return {
    command, active,
    undo: tool("undo", "撤销", "Undo", { command: "undo" }),
    redo: tool("redo", "重做", "Redo", { command: "redo" }),
    heading: tool("heading", "标题", "Heading", toggleNode("heading", "paragraph", { level: 2 }), "heading"),
    bold: tool("bold", "粗体", "Bold", toggleMark("bold"), "bold"),
    italic: tool("italic", "斜体", "Italic", toggleMark("italic"), "italic"),
    strike: tool("strike", "删除线", "Strikethrough", toggleMark("strike"), "strike"),
    code: tool("code", "行内代码", "Inline code", toggleMark("code"), "code"),
    list: tool("list", "列表", "List", toggleList("bulletList", "listItem"), "bulletList"),
    numbered: tool("numbered", "有序列表", "Numbered list", toggleList("orderedList", "listItem"), "orderedList"),
    table: tool("table", "表格", "Table", insertTable({ rows: 3, cols: 3 })),
    addRow: tool("add-row", "插入行", "Add row", addRowAfter()),
    addColumn: tool("add-column", "插入列", "Add column", addColumnAfter()),
    toggleHeader: tool("header", "切换表头", "Toggle header", toggleHeaderRow()),
    deleteRow: tool("delete-row", "删除行", "Delete row", deleteRow()),
    deleteColumn: tool("delete-column", "删除列", "Delete column", deleteColumn()),
  };
}

const maxImageBytes = 2 * 1024 * 1024;
const inlineImage = /^data:image\/(?:png|jpeg|gif|webp);base64,([a-z0-9+/]+={0,2})$/i;

function validImage(value: unknown) {
  if (typeof value !== "string") return false;
  const payload = inlineImage.exec(value)?.[1];
  if (!payload || payload.length % 4) return false;
  const padding = payload.endsWith("==") ? 2 : payload.endsWith("=") ? 1 : 0;
  return payload.length / 4 * 3 - padding <= maxImageBytes;
}

/** Apply one policy at link entry, file load and save. A link never carries credentials. */
export function validNoteLink(value: unknown): value is string {
  if (typeof value !== "string" || !/^https?:\/\/[^\s/\\]/i.test(value) || /[\s\\\u0000-\u001f]/.test(value)) return false;
  try {
    const url = new URL(value);
    return !!url.hostname && !/^https?:\/\/[^/?#]*@/i.test(value);
  } catch { return false; }
}

function validate(node: RichNodeJSON, depth = 0) {
  if (depth > 64 || typeof node.type !== "string") throw new Error("Invalid note structure");
  if (node.type === "image" && !validImage(node.attrs?.src)) throw new Error("Invalid note image");
  for (const mark of node.marks ?? []) {
    if (mark.type === "link" && !validNoteLink(mark.attrs?.href)) throw new Error("Invalid note link");
  }
  for (const child of node.content ?? []) validate(child, depth + 1);
}

/** Versioned, standalone note. The JSON tree keeps marks, table cells and embedded images. */
export function createNoteSession(source?: string, options: {
  /** Change the displayed image size without changing its saved attributes or undo history. */
  renderImage?: (props: RichNodeViewProps) => JSX.Element;
} = {}) {
  let doc: RichNodeJSON | undefined;
  if (source !== undefined) {
    const note = JSON.parse(source);
    if (note?.version !== 1 || note.doc?.type !== "doc") throw new Error("Unsupported note format");
    validate(note.doc);
    doc = note.doc;
  }
  const render = options.renderImage;
  const kit = StarterKit.configure({ link: { openOnClick: false }, ...(render ? { image: false } : {}) });
  return createRichEditor({
    doc, extensions: render ? [kit, RichImage.extend({ addNodeView: () => render }), TableKit] : [kit, TableKit],
    plugins: [search({ matchClass: "bg-amber-400/30", activeMatchClass: "bg-amber-400/70" })],
  });
}

export function serializeNote(editor: RichEditorSession) {
  const doc = editor.getJSON();
  validate(doc);
  return JSON.stringify({ version: 1, doc }, null, 2);
}

export function insertNoteImage(editor: RichEditorSession, image: {
  name: string; data: Uint8Array; mime: string; width?: number; height?: number;
}) {
  if (!/^image\/(png|jpeg|gif|webp)$/i.test(image.mime) || !image.data.length || image.data.length > maxImageBytes) {
    return false;
  }
  const scale = Math.min(1, 380 / (image.width || 380), 220 / (image.height || 220));
  return editor.insertContent({ type: "image", attrs: {
    src: "data:" + image.mime + ";base64," + Buffer.from(image.data).toString("base64"),
    alt: image.name, width: image.width && Math.round(image.width * scale),
    height: image.height && Math.round(image.height * scale),
  } });
}
