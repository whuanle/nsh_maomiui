import { withComponentStyles } from "maomi-ui";
import { RichEditor as NativeRichEditor, createRichEditor, StarterKit, TableKit, type RichEditorSession, type RichNodeJSON } from "nsh/base";

export { createRichEditor, RichEditorPlugin, RichEditorSession, RichExtension, RichSchema, StarterKit, TableKit } from "nsh/base";

export const RichEditor = withComponentStyles("RichEditor", NativeRichEditor, "classes");
export type {
  RichEditorProps, RichEditorRef, RichEditorOptions, RichEditorChange, RichEditorSelection,
  RichEditorStateJSON, RichNodeJSON, RichSchemaSpec, RichPluginSpec,
} from "nsh/base";

export {
  insertTable, setLink, toggleList, toggleMark, toggleNode, unsetLink, type RichCommand,
} from "nsh/base";

const inlineImage = /^data:image\/(?:png|jpeg|gif|webp);base64,[a-z0-9+/]+=*$/i;
function validate(node: RichNodeJSON, depth = 0) {
  if (depth > 64 || typeof node.type !== "string") throw new Error("Invalid note structure");
  if (node.type === "image" && !inlineImage.test(String(node.attrs?.src))) throw new Error("Invalid note image");
  for (const mark of node.marks ?? []) {
    if (mark.type === "link" && !/^https?:\/\//i.test(String(mark.attrs?.href))) throw new Error("Invalid note link");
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
  return createRichEditor({ doc, extensions: [StarterKit.configure({ link: { openOnClick: false } }), TableKit] });
}

export function serializeNote(editor: RichEditorSession) {
  const doc = editor.getJSON();
  validate(doc);
  return JSON.stringify({ version: 1, doc }, null, 2);
}

export function insertNoteImage(editor: RichEditorSession, image: {
  name: string; data: Uint8Array; mime: string; width?: number; height?: number;
}) {
  if (!/^image\/(png|jpeg|gif|webp)$/i.test(image.mime) || !image.data.length || image.data.length > 2 * 1024 * 1024) {
    return false;
  }
  const scale = Math.min(1, 380 / (image.width || 380), 220 / (image.height || 220));
  return editor.insertContent({ type: "image", attrs: {
    src: "data:" + image.mime + ";base64," + Buffer.from(image.data).toString("base64"),
    alt: image.name, width: image.width && Math.round(image.width * scale),
    height: image.height && Math.round(image.height * scale),
  } });
}
