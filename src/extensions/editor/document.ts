import { batch, signal } from "nsh";

/** A host can mediate file access without giving the editor global disk permissions. */
export interface EditorFiles {
  read(path: string): Promise<Uint8Array>;
  write(path: string, bytes: Uint8Array): Promise<void>;
}

export class EditorFileError extends Error {
  constructor(readonly reason: "encoding" | "tooLarge" | "mixedEndings" | "conflict" | "busy" | "verification") {
    super(reason);
  }
}

const limit = 8 * 1024 * 1024; // NSH fs/promises.writeFile
function decode(bytes: Uint8Array) {
  if (bytes.length > limit) throw new EditorFileError("tooLarge");
  try {
    const raw = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(bytes);
    if (!raw.includes("\0")) return raw;
  } catch { /* Invalid UTF-8 should not turn into a lossy replacement edit. */ }
  throw new EditorFileError("encoding");
}

/**
 * Owns the last confirmed snapshot, independent of the editor's undo stack.
 * Supply the original bytes for an existing file. The editor sees LF without
 * a BOM. A serializer may canonicalize the draft, e.g. a rich document.
 */
export function createEditorDocument(source?: { path: string; bytes: Uint8Array }, normalize?: (text: string) => string) {
  let disk = source ? decode(source.bytes) : "";
  const bom = disk.startsWith("\ufeff");
  const crlf = disk.includes("\r\n");
  const normalized = disk.slice(bom ? 1 : 0).replace(/\r\n/g, "\n");
  if (normalized.includes("\r") || (crlf && /(^|[^\r])\n/.test(disk))) {
    throw new EditorFileError("mixedEndings");
  }
  const initial = normalize ? normalize(normalized) : normalized;
  const path = signal(source?.path);
  const before = signal(initial);
  const text = signal(initial);
  const saving = signal(false);
  const dirty = () => before() !== text();

  async function save(files: EditorFiles, target: string): Promise<boolean> {
    if (saving()) throw new EditorFileError("busy");
    const snapshot = text();
    const raw = (bom ? "\ufeff" : "") + (crlf ? snapshot.replace(/\r?\n/g, "\r\n") : snapshot);
    const bytes = new TextEncoder().encode(raw);
    if (decode(bytes) !== raw) throw new EditorFileError("encoding");
    saving.set(true);
    try {
      // A picked Save As destination has its own native overwrite confirmation.
      if (path() === target && decode(await files.read(target)) !== disk) throw new EditorFileError("conflict");
      await files.write(target, bytes);
      if (decode(await files.read(target)) !== raw) throw new EditorFileError("verification");
      disk = raw;
      batch(() => { path.set(target); before.set(snapshot); });
      return !dirty(); // A concurrent edit must prevent a pending close.
    } finally {
      saving.set(false);
    }
  }

  return { path: () => path(), before: () => before(), text, dirty, saving: () => saving(), save,
    lineEnding: crlf ? "CRLF" : "LF", bom } as const;
}

export type EditorDocument = ReturnType<typeof createEditorDocument>;
