import { withComponentStyles } from "maomi-ui";
import { RichEditor as NativeRichEditor, createRichEditor, search, StarterKit, TableKit, type RichEditorSession, type RichNodeJSON } from "nsh/base";

export { createRichEditor, RichEditorPlugin, RichEditorSession, RichExtension, RichSchema, StarterKit, TableKit } from "nsh/base";

export const RichEditor = withComponentStyles("RichEditor", NativeRichEditor, "classes");
export type {
  RichEditorProps, RichEditorRef, RichEditorOptions, RichEditorChange, RichEditorSelection,
  RichEditorStateJSON, RichNodeJSON, RichSchemaSpec, RichPluginSpec,
} from "nsh/base";

export {
  addColumnAfter, addRowAfter, deleteColumn, deleteRow, insertTable, toggleHeaderRow,
  findNext, findPrev, replaceAll, replaceNext, setSearchState,
  setLink, toggleList, toggleMark, toggleNode, unsetLink, type RichCommand,
} from "nsh/base";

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
export function createNoteSession(source?: string) {
  let doc: RichNodeJSON | undefined;
  if (source !== undefined) {
    const note = JSON.parse(source);
    if (note?.version !== 1 || note.doc?.type !== "doc") throw new Error("Unsupported note format");
    validate(note.doc);
    doc = note.doc;
  }
  return createRichEditor({
    doc, extensions: [StarterKit.configure({ link: { openOnClick: false } }), TableKit],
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
