import { cleanup } from "nsh";
import { defineCommand, useI18n, type CommandAction, type CommandDefinition } from "maomi-ui";

export interface EditorToolbarOptions {
  /** Bind the same read-only, busy and composition flags as the editor. */
  disabled?: () => boolean;
  /** Per-command overrides, e.g. { bold: "加粗" }. */
  labels?: Readonly<Record<string, CommandDefinition["label"]>>;
  onError?: (error: unknown, id: string) => void;
}

export interface EditorToolDefinition<T> extends Omit<CommandDefinition, "execute" | "checked" | "canExecute"> {
  execute(editor: T): unknown;
  checked?: (editor: T) => boolean;
  canExecute?: (editor: T) => boolean;
  /** Synchronous edits return focus by default. Opt out for popups, or opt in after async work. */
  focus?: boolean;
}

/** Commands are owned by the editing surface, independent of where/how often they are rendered. */
export function useToolFactory<T extends { focus(): void }>(current: () => T | undefined, options: EditorToolbarOptions) {
  const i18n = useI18n();
  let live = true;
  cleanup(() => { live = false; });
  const available = () => live && !options.disabled?.() ? current() : undefined;
  function command(definition: EditorToolDefinition<T>): CommandAction {
    const { execute, canExecute, checked, focus, ...base } = definition;
    return defineCommand({
      ...base,
      label: () => {
        const label = options.labels?.[base.id] ?? base.label;
        return typeof label === "function" ? label() : label;
      },
      checked: checked && (() => {
        const editor = live && current();
        return !!editor && checked(editor);
      }),
      canExecute: () => {
        const editor = available();
        return !!editor && (!canExecute || canExecute(editor));
      },
      execute: () => {
        const editor = available();
        if (!editor) return;
        const result = execute(editor);
        if (result && typeof (result as PromiseLike<unknown>).then === "function") {
          return Promise.resolve(result).then(() => {
            if (focus && available() === editor) editor.focus();
          });
        }
        if (focus !== false && available() === editor) editor.focus();
      },
      onError: error => {
        if (!live) return;
        if (base.onError) base.onError(error);
        else options.onError?.(error, base.id);
      },
    });
  }
  const label = (zh: string, en: string) => () => i18n.locale().startsWith("zh") ? zh : en;
  return { command, label };
}
