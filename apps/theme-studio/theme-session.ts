import { readFile, writeFile } from "fs/promises";
import { FileDialog } from "nsh/desktop";
import { signal } from "nsh";
import { usePersistentState } from "maomi-ui";
import {
  checkProject, differences, exportProject, importProject, newProject, validDraft,
  type Draft, type Output, type Project,
} from "../../cases/theme-project";

const filters = [{ name: "JSON", extensions: ["json"] }];
export interface ThemeFiles {
  open(): Promise<string | null>;
  save(name: string): Promise<string | null>;
}

export const dialogs: ThemeFiles = {
  open: () => FileDialog.openFile({ filters }),
  save: fileName => FileDialog.saveFile({ fileName, filters }),
};

export async function writeTheme(files: ThemeFiles, draft: Draft, format: Output) {
  const document = exportProject(draft, format) + "\n";
  const path = await files.save({ native: "theme.json", full: "maomi.json", patch: "maomi.patch.json" }[format]);
  if (!path) return false;
  await writeFile(path, new TextEncoder().encode(document));
  return true;
}
export async function readTheme(files: ThemeFiles) {
  const path = await files.open();
  if (!path) return null;
  const bytes = await readFile(path);
  if (bytes.length > 512 * 1024) throw Error("512 KB");
  return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
}

export function themeHistory(read: () => Draft, set: (value: Draft) => void) {
  const past = signal<Draft[]>([]);
  const future = signal<Draft[]>([]);
  let last = "", time = 0;
  function commit(next: Draft, field = "") {
    checkProject(next.current);
    const previous = read();
    if (JSON.stringify(next) === JSON.stringify(previous)) return;
    const now = Date.now();
    if (!field || field !== last || now - time > 450) past.set([...past().slice(-59), previous]);
    last = field;
    time = now;
    future.set([]);
    set(next);
  }
  const move = (from: typeof past, into: typeof past) => {
    const value = from().at(-1);
    if (!value) return;
    into.set([...into(), read()]);
    from.set(from().slice(0, -1));
    last = "";
    set(value);
  };
  function preview(text: string, mode: "merge" | "replace") {
    const snapshot = read();
    const candidate = importProject(text, snapshot.current, mode);
    return {
      changes: differences(snapshot, candidate),
      apply() {
        if (read() !== snapshot) throw Error("Draft changed");
        // Importing a replacement makes it the source for the next incremental export.
        commit({ current: candidate, baseline: mode === "replace" ? candidate : snapshot.baseline });
      },
    };
  }
  return {
    commit, preview, canUndo: () => past().length > 0, canRedo: () => future().length > 0,
    undo: () => move(past, future), redo: () => move(future, past),
    edit: (current: Project, field?: string) => commit({ ...read(), current }, field),
  };
}

export function useThemeSession() {
  const initial = newProject();
  const state = usePersistentState<Draft>("maomi.theme.editor.v1", { baseline: initial, current: initial },
    { version: 1, debounce: 280, validate: validDraft, sync: false });
  return { state, ...themeHistory(state.value, state.set) };
}
