import { readFile, writeFile } from "fs/promises";
import { FileDialog } from "nsh/desktop";
import { signal } from "nsh";
import { usePersistentState, type ThemeAppearance, type ThemeDensity, type ThemePreset, type StyleFamily } from "maomi-ui";
import {
  checkProject, differences, exportProject, importProject, newProject, validDraft,
  type Draft, type Output, type Project, type Target,
} from "../../cases/theme-project";
import { colorSlots, mainPart, type ColorSlot } from "../../cases/theme-components";

import type { Mood } from "./theme-palette";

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

type Section = "style" | "color" | "shape" | "override" | "glass" | "gradient" | "motion" | "file";

export function useThemeSession(preview?: ThemePreset) {
  // A preset showcase has its own storage so a preview cannot overwrite the user's working draft.
  const initial = newProject(preview);
  const key = "maomi.theme.editor.v1" + (preview ? ".preview." + preview : "");
  const state = usePersistentState<Draft>(key, { baseline: initial, current: initial },
    { version: 1, debounce: 280, validate: validDraft, sync: false });
  const history = themeHistory(state.value, state.set);
  const project = () => state.value().current;
  function setDensity(density: ThemeDensity) {
    const current = project();
    history.edit({ ...current, design: { ...current.design, density } });
  }
  // Return to the same control after inspecting another page. These selections
  // are local to this session and never appear in saved or exported themes.
  const sample = { title: signal("Studio"), saved: signal("Studio"), sync: signal(true), rate: signal("auto") };
  const selection = {
    section: signal<Section>(preview ? "style" : "color"), family: signal<StyleFamily>("fields"), color: signal("primary"), target: signal<Target>("Dialog"),
    part: signal(mainPart("Dialog")), slot: signal<ColorSlot>("background"), stopIndex: signal(1),
    follow: signal(true), current: signal<Target>(),
    mood: signal<Mood>("balanced"), both: signal(true), locked: signal<string[]>([]),
  };
  function selectPart(part: string) {
    selection.part.set(part);
    selection.slot.set(colorSlots(selection.target(), part)[0]);
  }
  function selectTarget(target: Target) {
    if (selection.target() === target) return;
    selection.target.set(target);
    selectPart(mainPart(target));
  }
  function showExample(target?: Target) {
    selection.current.set(target);
    if (target && selection.follow()) selectTarget(target);
  }
  // The title bar panel is transient. Keep even an unconfirmed import across openings.
  const files = {
    input: signal(""), format: signal<Output>("patch"), busy: signal(false), status: signal(""),
    pending: signal<ReturnType<typeof history.preview> | null>(null),
  };
  return { state, project, setDensity, sample, selection, selectPart, selectTarget, showExample, files, ...history };
}

/** An embedding app can own the draft and share its display preferences with the editor. */
export interface LiveTheme {
  session: ReturnType<typeof useThemeSession>;
  setAppearance(value: ThemeAppearance): void;
  reduced(): boolean;
  setReduced(value: boolean): void;
}
