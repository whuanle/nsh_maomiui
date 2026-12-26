import { effect, signal, split, token, untracked } from "nsh";
import {
  DiffView as BaseDiffView, Editor as BaseEditor, TextView as BaseTextView,
  type DiffLineRange, type DiffStats, type DiffViewProps as BaseDiffViewProps, type DiffViewRef,
  type EditorProps as BaseEditorProps, type EditorSelection, type TextViewDocument,
  type TextViewProps as BaseTextViewProps,
} from "nsh/base";
import { controlledDisplay } from "./field-feedback";

export type {
  DiffLayout, DiffLineRange, DiffStats, EditorCommand, EditorDiagnostic, EditorRef,
  EditorSelection, TextViewDocument, TextViewLinkPressEvent, TextViewRef, TextViewSelectionEvent,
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
  const display = controlledDisplay(replacement);
  effect(() => {
    const next = options.value;
    if (next !== nativeText) {
      nativeText = next;
      replacement.set(next);
    }
  });
  const locked = () => options.readOnly || !options.onChange;
  return (
    <BaseEditor {...native} defaultValue={initial} value={display.displayed()} readOnly={locked()}
      focusVisibleStyle={native.focusVisibleStyle ?? { outlineStyle: "solid", outlineWidth: 2, outlineColor: token("ring") }}
      onChange={({ value }) => {
        nativeText = value;
        if (!locked()) options.onChange?.(value);
        if (options.value === value) {
          replacement.set(null);
        } else {
          nativeText = options.value;
          replacement.set(nativeText);
          display.reconcile(value);
        }
      }}
      onSelectionChange={({ selections }) => options.onSelectionChange?.(selections)} />
  );
}

export type TextViewProps = Omit<BaseTextViewProps, "links" | "markdown" | "html" | "document"> & (
  | { markdown: string; html?: never; document?: never }
  | { html: string; markdown?: never; document?: never }
  | { document: TextViewDocument; markdown?: never; html?: never }
);

/** Link presses are reported to the caller. The view never launches an external app. */
export function TextView(props: TextViewProps) {
  return <BaseTextView {...props} links="report" selectable={props.selectable ?? true} />;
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
