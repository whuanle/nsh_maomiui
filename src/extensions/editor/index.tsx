import { useComponentStyles } from "maomi-ui";
import { cleanup, effect, signal, split, token, untracked } from "nsh";
import {
  DiffView as BaseDiffView, Editor as BaseEditor,
  type DiffLineRange, type DiffStats, type DiffViewProps as BaseDiffViewProps, type DiffViewRef,
  type EditorProps as BaseEditorProps, type EditorSelection, type EditorRef, type EditorCommand,
} from "nsh/base";
import { useToolFactory, type EditorToolbarOptions } from "./commands";

export { EditorToolbar, type EditorToolbarProps } from "./toolbar";
export {
  parseEditorToolbarLayout, resolveEditorToolbarItems, useEditorToolbarLayout,
  type EditorToolbarItem, type EditorToolbarLayout, type EditorToolbarLayoutOptions,
} from "./toolbar-layout";
export type { EditorToolDefinition, EditorToolbarOptions } from "./commands";

/** Attach ref to one Editor. Use command() to add application-specific actions to the same surface. */
export function useEditorToolbar(options: EditorToolbarOptions = {}) {
  const editor = signal<EditorRef | undefined>(undefined);
  cleanup(() => editor.set(undefined));
  const { command, label } = useToolFactory(editor, options);
  const tool = (id: EditorCommand, zh: string, en: string) =>
    command({ id, label: label(zh, en), execute: view => view.run(id) });
  return {
    ref: (view: EditorRef) => editor.set(view), editor: () => editor(), command,
    undo: tool("undo", "撤销", "Undo"),
    redo: tool("redo", "重做", "Redo"),
    indent: tool("indent", "缩进", "Indent"),
    outdent: tool("outdent", "减少缩进", "Outdent"),
    toggleComment: tool("toggleComment", "切换注释", "Toggle comment"),
    duplicateLinesDown: tool("duplicateLinesDown", "复制到下一行", "Duplicate lines"),
  };
}

export type {
  DiffLayout, DiffLineRange, DiffStats, EditorCommand, EditorDiagnostic, EditorRef, EditorSelection,
} from "nsh/base";

// Use native classes so a caller can override individual utilities or provide inline style.
export type EditorVariant = "plain" | "outlined" | "filled";

function surface(variant: EditorVariant | undefined, classes?: string) {
  if (!variant || variant === "plain") return classes;
  const base = variant === "outlined" ? "rounded-lg border border-input bg-card" : "rounded-lg bg-secondary";
  return classes ? base + " " + classes : base;
}

export interface EditorProps extends Omit<BaseEditorProps,
  "value" | "defaultValue" | "onChange" | "onSelectionChange" | "accessibilityLabel"> {
  variant?: EditorVariant;
  accessibilityLabel: string;
  value: string;
  /** Omitting the callback makes the document read-only. */
  onChange?: (value: string) => void;
  onSelectionChange?: (selections: EditorSelection[]) => void;
}

export function Editor(source: EditorProps) {
  const props = useComponentStyles("Editor", source, "classes");
  const [options, native] = split(props, ["value", "onChange", "onSelectionChange", "readOnly", "variant", "class"] as const);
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
    <BaseEditor {...native} class={surface(options.variant, options.class)}
      defaultValue={initial} value={echo() ?? replacement()} readOnly={locked()}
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
  variant?: EditorVariant;
  before: string;
  after: string;
  accessibilityLabel: string;
  onStatsChange?: (stats: DiffStats) => void;
  onSelectionChange?: (range: DiffLineRange | null) => void;
  ref?: (ref: ReadOnlyDiffRef) => void;
}

export function DiffView(source: DiffViewProps) {
  const props = useComponentStyles("DiffView", source, "classes");
  const [options, native] = split(props, ["before", "after", "onSelectionChange", "onStatsChange", "variant", "class"] as const);
  return (
    <BaseDiffView {...native} class={surface(options.variant, options.class)} oldValue={options.before} newValue={options.after}
      onStatsChange={({ stats }) => options.onStatsChange?.(stats)}
      onLineSelectionChange={({ range }) => options.onSelectionChange?.(range)} />
  );
}

export { createEditorDocument, EditorFileError, type EditorFiles, type EditorDocument } from "./document";
