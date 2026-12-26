import { effect, signal, split, token, untracked } from "nsh";
import {
  DiffView as BaseDiffView, Editor as BaseEditor,
  type DiffLineRange, type DiffStats, type DiffViewProps as BaseDiffViewProps, type DiffViewRef,
  type EditorProps as BaseEditorProps, type EditorSelection,
} from "nsh/base";

export type {
  DiffLayout, DiffLineRange, DiffStats, EditorCommand, EditorDiagnostic, EditorRef, EditorSelection,
} from "nsh/base";

export interface EditorProps extends Omit<BaseEditorProps,
  "value" | "defaultValue" | "onChange" | "onSelectionChange" | "accessibilityLabel"> {
  accessibilityLabel: string;
  value: string;
  /** Omitting the callback makes the document read-only. */
  onChange?: (value: string) => void;
  onSelectionChange?: (selections: EditorSelection[]) => void;
}

export function Editor(props: EditorProps) {
  const [options, native] = split(props, ["value", "onChange", "onSelectionChange", "readOnly"] as const);
  // In NSH 0.8.1 an accepted keystroke echoed back after the next one can
  // replace newer text. Only send external changes and rejected edits.
  const initial = untracked(() => options.value);
  let nativeText = initial;
  const replacement = signal<string | null>(null);
  const echo = signal<string | null>(null);
  effect(() => {
    const next = options.value;
    if (next !== nativeText) {
      nativeText = next;
      replacement.set(next);
    }
  });
  const locked = () => options.readOnly || !options.onChange;
  return (
    <BaseEditor {...native} defaultValue={initial} value={echo() ?? replacement()} readOnly={locked()}
      focusVisibleStyle={native.focusVisibleStyle ?? { outlineStyle: "solid", outlineWidth: 2, outlineColor: token("ring") }}
      onChange={({ value }) => {
        nativeText = value;
        if (!locked()) options.onChange?.(value);
        if (options.value === value) {
          replacement.set(null);
        } else {
          nativeText = options.value;
          replacement.set(nativeText);
          // NSH skips unchanged values. Echo the rejected edit before restoring
          // the parent's value so repeated rejections also update the native view.
          echo.set(value);
          queueMicrotask(() => echo.set(null));
        }
      }}
      onSelectionChange={({ selections }) => options.onSelectionChange?.(selections)} />
  );
}

export type ReadOnlyDiffRef = Omit<DiffViewRef, "acceptHunk" | "revertHunk">;
export interface DiffViewProps extends Omit<BaseDiffViewProps,
  "oldValue" | "newValue" | "patch" | "accessibilityLabel" | "onChange" | "renderHunkActions" |
  "onLineSelectionChange" | "onStatsChange" | "ref"> {
  before: string;
  after: string;
  accessibilityLabel: string;
  onStatsChange?: (stats: DiffStats) => void;
  onSelectionChange?: (range: DiffLineRange | null) => void;
  ref?: (ref: ReadOnlyDiffRef) => void;
}

export function DiffView(props: DiffViewProps) {
  const [options, native] = split(props, ["before", "after", "onSelectionChange", "onStatsChange"] as const);
  return (
    <BaseDiffView {...native} oldValue={options.before} newValue={options.after}
      onStatsChange={({ stats }) => options.onStatsChange?.(stats)}
      onLineSelectionChange={({ range }) => options.onSelectionChange?.(range)} />
  );
}
