import { signal, type KeyBindingOptions } from "nsh";

export interface CommandDefinition {
  id: string;
  label: string | (() => string);
  shortcut?: string;
  keywords?: string[];
  group?: string;
  destructive?: boolean;
  checked?: () => boolean;
  canExecute?: () => boolean;
  execute: () => unknown;
  onError?: (error: unknown) => void;
  when?: KeyBindingOptions["when"];
  repeat?: boolean;
}

export interface CommandAction {
  readonly id: string;
  readonly shortcut?: string;
  readonly definition: Readonly<CommandDefinition>;
  label(): string;
  enabled(): boolean;
  busy(): boolean;
  error(): unknown;
  execute(): Promise<boolean>;
}

/** One action can back several surfaces. Re-entry is blocked until the action settles. */
export function defineCommand(definition: CommandDefinition): CommandAction {
  if (!definition.id.trim()) throw new Error("A command needs an id");
  const busy = signal(false);
  const error = signal<unknown>(null);
  const enabled = () => !busy() && (definition.canExecute?.() ?? true);
  return {
    id: definition.id,
    shortcut: definition.shortcut,
    definition,
    label: () => typeof definition.label === "function" ? definition.label() : definition.label,
    busy, error, enabled,
    async execute() {
      if (!enabled()) return false;
      busy.set(true);
      error.set(null);
      try {
        const result = definition.execute();
        if (result && typeof (result as PromiseLike<unknown>).then === "function") await result;
        return true;
      } catch (reason) {
        error.set(reason);
        definition.onError?.(reason);
        return false;
      } finally {
        busy.set(false);
      }
    },
  };
}
