import { cleanup, computed, context, effect, keymap, signal, View, type JSX, type KeyBindingOptions } from "nsh";
import type { CommandItem } from "nsh/base";
import type { MenuItemOption, ToolbarItem } from "./composites";
import { useProviderStyles } from "./component-styles";
import { usePageActive } from "./page-active";
import { styledChildren, tw, type TailwindProps } from "./tailwind";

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

export interface CommandRegistry {
  get(id: string): CommandAction | undefined;
  execute(id: string): Promise<boolean>;
  menuItems(ids?: readonly string[]): MenuItemOption[];
  toolbarItems(ids?: readonly string[]): ToolbarItem[];
  paletteItems(ids?: readonly string[]): CommandItem[];
}

export interface CommandScopeProps extends TailwindProps {
  commands: readonly CommandAction[];
  enabled?: boolean;
  /** Only bind shortcuts while a descendant has keyboard focus. */
  whenFocused?: boolean;
  children?: JSX.Element;
}

interface Scope {
  registry: CommandRegistry;
  actions(): Map<string, CommandAction>;
  composing(input: symbol, active: boolean): void;
}

// Actions and their keyboard bindings stay in their owning native tree.
const Commands = context<Scope | null>(null);

export function useCommands(): CommandRegistry {
  const scope = Commands();
  if (!scope) throw new Error("useCommands requires a CommandScope");
  return scope.registry;
}

export function useCommandInput() {
  const scope = Commands();
  if (!scope) return;
  const input = Symbol();
  cleanup(() => scope.composing(input, false));
  return (active: boolean) => scope.composing(input, active);
}

function registryFor(actions: Scope["actions"]): CommandRegistry {
  const get = (id: string) => actions().get(id);
  function list(ids?: readonly string[]) {
    const all = actions();
    if (!ids) return Array.from(all.values());
    return ids.flatMap(id => all.get(id) ?? []);
  }
  const item = (command: CommandAction) => ({
    id: command.id, label: command.label(), disabled: !command.enabled(),
  });
  return {
    get,
    execute: id => get(id)?.execute() ?? Promise.resolve(false),
    menuItems: ids => list(ids).map(command => ({
      ...item(command), checked: command.definition.checked?.(),
      destructive: command.definition.destructive,
      shortcut: command.shortcut && keymap.label(command.shortcut),
    })),
    toolbarItems: ids => list(ids).map(command => ({
      ...item(command), pressed: command.definition.checked?.(),
    })),
    paletteItems: ids => list(ids).map(command => ({
      ...item(command), checked: command.definition.checked?.(),
      keywords: command.definition.keywords, group: command.definition.group, shortcut: command.shortcut,
    })),
  };
}

export function CommandScope(source: CommandScopeProps) {
  const props = useProviderStyles("CommandScope", source);
  const parent = Commands();
  const pageActive = usePageActive();
  const focused = signal(false);
  const composing = new Set<symbol>();
  const active = () => pageActive() && props.enabled !== false;
  const actions = computed(() => {
    const visible = new Map(parent?.actions());
    if (active()) for (const command of props.commands) visible.set(command.id, command);
    return visible;
  });
  const scope: Scope = {
    registry: registryFor(actions),
    actions,
    composing(input, active) {
      if (active) composing.add(input);
      else composing.delete(input);
      parent?.composing(input, active);
    },
  };
  effect(() => {
    if (!active() || (props.whenFocused && !focused())) return;
    const ids = new Set<string>();
    const keys = new Set<string>();
    for (const command of props.commands) {
      if (ids.has(command.id)) throw new Error("Duplicate command id: " + command.id);
      ids.add(command.id);
      if (!command.shortcut) continue;
      const label = keymap.label(command.shortcut);
      if (keys.has(label)) throw new Error("Duplicate command shortcut: " + label);
      keys.add(label);
      const { when, repeat } = command.definition;
      const editingKey = /^(enter|escape|tab|space)$/i.test(command.shortcut);
      // NSH scopes each binding to its native window and gives focused inputs
      // their editing keys. A disabled inner action still shadows its shortcut.
      cleanup(keymap.bind(command.shortcut, () => {
        if (!composing.size && active()) void command.execute();
      }, { when: when ?? (editingKey ? "notEditing" : undefined), repeat }));
    }
  });
  return Commands.Provider({
    value: scope,
    get children() {
      if (!("whenFocused" in props)) return styledChildren(props);
      return (
        <View class={tw(props)} onFocusIn={() => focused.set(true)} onFocusOut={() => focused.set(false)}>
          {props.children}
        </View>
      );
    },
  });
}
