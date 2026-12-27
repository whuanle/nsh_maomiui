import { cleanup, context, signal, Storage, untracked, type JSX } from "nsh";
import { Window, type WindowOptions } from "nsh/desktop";
import { Dialog } from "../ui/composites/composites";
import { useProviderStyles } from "../ui/design/component-styles";
import { ContextBridge } from "../ui/design/context";
import { FeedbackProvider } from "../ui/composites/feedback";
import { OverlayProvider } from "../ui/composites/overlay-manager";
import { captureContext, type ContextSnapshot } from "../foundation/scope";
import { StyledContent, type TailwindProps } from "../ui/design/tailwind";
import { WindowRegistrationContext, WindowScope, useWindowContext } from "./window-context";
import { supportsNativeWindow } from "../platform/window-info";

export type WindowResult<T> =
  | { confirmed: true; value: T }
  | { confirmed: false; reason: "close" | "parentClose" | "disposed" };

export interface ManagedWindowInfo {
  readonly name: string;
  readonly id: string;
  readonly parentId: string | null;
  readonly group?: string;
  readonly modal: boolean;
}

type Guard = (reason: "confirm" | "close" | "parentClose") => boolean | Promise<boolean>;
type Listener = (message: unknown) => void;

export interface ManagedWindow<P, R> extends ManagedWindowInfo {
  readonly params: P;
  readonly result: Promise<WindowResult<R>>;
  confirm(value: R): Promise<boolean>;
  close(): Promise<boolean>;
  focus(): boolean;
  onBeforeClose(guard: Guard): () => void;
  onMessage(listener: Listener): () => void;
}

type Presentation = Omit<WindowOptions, "id" | "parent" | "closeOnPress" | "closeOnBlur" | "closeOnEscape">;
export interface ManagedWindowOptions extends Presentation {
  id?: string;
  group?: string;
  /** A dialog defaults to the window where useWindowManager ran. */
  parent?: string | null;
}

export interface WindowDefinition<P, R> {
  name: string;
  multiple?: boolean;
  group?: string;
  options?: Presentation;
  /** Opt into session restore for nonmodal windows. Validate the saved JSON before opening. */
  restore?: (params: unknown) => params is P;
  render(window: ManagedWindow<P, R>): JSX.Element;
}

export function defineWindow<P = void, R = void>(definition: WindowDefinition<P, R>) {
  return definition;
}

export interface WindowSession {
  version: 1;
  windows: { name: string; id: string; params?: unknown; parentId: string | null }[];
}

interface Entry {
  info: ManagedWindowInfo;
  options: WindowOptions;
  source?: ContextSnapshot;
  handle: unknown;
  params: unknown;
  restorable: boolean;
  guards: Set<Guard>;
  listeners: Set<Listener>;
  render(): JSX.Element;
  finish(result: WindowResult<unknown>): void;
}

interface Host {
  entries(): readonly Entry[];
  mount(snapshot: ContextSnapshot): () => void;
  bind(snapshot: ContextSnapshot, parent?: string): WindowManager;
  registerScope(id: string): () => void;
  nativeClosed(entry: Entry): void;
}

const hosts = new WeakMap<WindowManager, Host>();
const ManagerContext = context<WindowManager | null>(null);

export interface WindowManager {
  register<P, R>(definition: WindowDefinition<P, R>): void;
  open<P, R>(definition: WindowDefinition<P, R>, params: NoInfer<P>, options?: ManagedWindowOptions): ManagedWindow<P, R>;
  openDialog<P, R>(definition: WindowDefinition<P, R>, params: NoInfer<P>, options?: ManagedWindowOptions): Promise<WindowResult<R>>;
  readonly windows: () => readonly ManagedWindowInfo[];
  focus(id: string): boolean;
  close(id: string): Promise<boolean>;
  closeAll(group?: string): Promise<boolean>;
  send(id: string, message: unknown): boolean;
  snapshot(): WindowSession;
  restore(session: unknown): number;
  saveSession(key: string): Promise<void>;
  restoreSession(key: string): Promise<number>;
}

/** A manager belongs to one application. All bound facades share the same entries. */
export function createWindowManager(): WindowManager {
  const entries = signal<readonly Entry[]>([]);
  const current = () => untracked(entries);
  const find = (id: string) => current().find(entry => entry.info.id === id);
  const definitions = new Map<string, { token: object; restore(record: WindowSession["windows"][number]): boolean }>();
  const scopes = new Set<string>();
  const parentExists = (id: string) => !!find(id) || scopes.has(id)
    || (supportsNativeWindow && !!untracked(() => Window.get(id)));
  let sequence = 0;
  let root: ContextSnapshot | undefined;
  let disposed = false;

  function register<P, R>(definition: WindowDefinition<P, R>) {
    const name = definition.name;
    if (!name.trim()) throw new Error("A managed window needs a name");
    const known = definitions.get(name);
    if (known && known.token !== definition) throw new Error("Duplicate window definition: " + name);
    if (known) return;
    definitions.set(name, {
      token: definition,
      restore(record) {
        if (!definition.restore?.(record.params) || definition.options?.modal) return false;
        if (!definition.multiple && current().some(entry => entry.info.name === name)) return false;
        open(definition, record.params, { id: record.id, parent: record.parentId });
        return true;
      },
    });
  }

  function focus(id: string) {
    const entry = find(id);
    if (!entry) return false;
    if (supportsNativeWindow) Window.get(id)?.focus();
    else if (current().at(-1) !== entry) entries.set([...current().filter(item => item !== entry), entry]);
    return true;
  }

  // Children are opened after parents. Keep the close order independent of focus changes.
  function family(roots: Entry[]) {
    const result = new Set<Entry>();
    function visit(entry: Entry) {
      if (result.has(entry)) return;
      for (const child of current()) if (child.info.parentId === entry.info.id) visit(child);
      result.add(entry);
    }
    for (const entry of roots) visit(entry);
    return result;
  }

  function finish(targets: Set<Entry>, roots: Entry[], result: WindowResult<unknown>) {
    if (!targets.size) return;
    entries.set(current().filter(entry => !targets.has(entry)));
    for (const entry of targets) {
      entry.guards.clear();
      entry.listeners.clear();
      entry.finish(roots.includes(entry) ? result : { confirmed: false, reason: "parentClose" });
    }
  }

  // All guards run before mutating the tree, so one veto also keeps the siblings open.
  const closing = new Set<Entry>();
  async function close(roots: Entry[], result: WindowResult<unknown>): Promise<boolean> {
    const targets = family(roots);
    for (const entry of targets) if (closing.has(entry) || !current().includes(entry)) return false;
    for (const entry of targets) closing.add(entry);
    try {
      for (const entry of targets) {
        const reason = !roots.includes(entry) ? "parentClose" : result.confirmed ? "confirm" : "close";
        for (const guard of entry.guards) {
          if (!await guard(reason)) return false;
        }
      }
      if (roots.some(entry => !current().includes(entry))) return false;
      finish(targets, roots, result);
      return true;
    } catch {
      return false;
    } finally {
      for (const entry of targets) closing.delete(entry);
    }
  }

  function open<P, R>(
    definition: WindowDefinition<P, R>, params: P, options: ManagedWindowOptions = {}, source?: ContextSnapshot,
  ): ManagedWindow<P, R> {
    if (disposed) throw new Error("WindowManagerProvider is unmounted");
    register(definition);
    const { name, multiple } = definition;
    const { id: requested, group, parent, ...presentation } = options;
    const existing = multiple ? (requested ? find(requested) : undefined)
      : current().find(entry => entry.info.name === name);
    if (existing?.info.name === name) {
      focus(existing.info.id);
      // Registration enforces a single definition object for every name.
      return existing.handle as ManagedWindow<P, R>;
    }
    let id = requested ?? name;
    if (!requested && multiple) {
      do { id = name + "-" + ++sequence; } while (find(id));
    }
    if (!id.trim() || parentExists(id)) {
      throw new Error("Invalid or duplicate window id: " + id);
    }
    const owner = parent ? find(parent) : undefined;
    if (parent === id || (owner && closing.has(owner)) || current().some(item => item.info.parentId === id)) {
      throw new Error("Invalid window parent or shadowed window id: " + id);
    }
    if (parent != null && !parentExists(parent)) {
      throw new Error("Missing parent window: " + parent);
    }
    const native: WindowOptions = {
      restoreBounds: !!definition.restore, ...definition.options, ...presentation, id, parent: parent ?? undefined,
      closeOnPress: false, closeOnEscape: false, closeOnBlur: false,
    };
    const info: ManagedWindowInfo = {
      id, name, parentId: parent ?? null, group: group ?? definition.group, modal: !!native.modal,
    };
    const guards = new Set<Guard>();
    const listeners = new Set<Listener>();
    let resolve!: (result: WindowResult<R>) => void;
    const result = new Promise<WindowResult<R>>(done => { resolve = done; });
    const handle: ManagedWindow<P, R> = {
      ...info, params, result,
      confirm: value => close([entry], { confirmed: true, value }),
      close: () => close([entry], { confirmed: false, reason: "close" }),
      focus: () => find(id) === entry && focus(id),
      onBeforeClose(guard) {
        guards.add(guard);
        return () => guards.delete(guard);
      },
      onMessage(listener) {
        listeners.add(listener);
        return () => listeners.delete(listener);
      },
    };
    const entry: Entry = {
      info, handle, params, guards, listeners, options: native, source,
      restorable: !!definition.restore && !info.modal,
      render: () => definition.render(handle),
      finish: value => resolve(value as WindowResult<R>),
    };
    entries.set([...current(), entry]);
    return handle;
  }

  function snapshot(): WindowSession {
    return {
      version: 1,
      windows: current().filter(entry => entry.restorable)
        .map(({ info, params }) => ({ name: info.name, id: info.id, parentId: info.parentId, params })),
    };
  }

  function restore(session: unknown) {
    const saved = session as Partial<WindowSession> | null;
    if (disposed || saved?.version !== 1 || !Array.isArray(saved.windows)) return 0;
    let restored = 0;
    // A web dialog can have been brought forward after its children were created.
    // Defer children until their parent exists. Cycles and missing parents are skipped.
    let pending = saved.windows;
    while (pending.length) {
      const deferred: WindowSession["windows"] = [];
      for (const item of pending) {
        if (!item || typeof item.name !== "string" || typeof item.id !== "string" || find(item.id)) continue;
        if (item.parentId !== null && typeof item.parentId !== "string") continue;
        if (item.parentId !== null && !parentExists(item.parentId)) {
          deferred.push(item);
          continue;
        }
        try {
          if (definitions.get(item.name)?.restore(item)) restored++;
        } catch {
          // A removed schema or an invalid record must not prevent restoration of other windows.
        }
      }
      if (deferred.length === pending.length) break;
      pending = deferred;
    }
    return restored;
  }

  function bind(source?: ContextSnapshot, parent?: string): WindowManager {
    const manager: WindowManager = {
      register, focus, snapshot, restore,
      windows: () => entries().map(entry => entry.info),
      open: (definition, params, options) => open(definition, params, options, source),
      openDialog(definition, params, options) {
        return open(definition, params, { parent, ...options, kind: "dialog", modal: true }, source).result;
      },
      close(id) {
        const entry = find(id);
        return entry ? close([entry], { confirmed: false, reason: "close" }) : Promise.resolve(false);
      },
      closeAll(group) {
        const roots = current().filter(entry => group === undefined || entry.info.group === group);
        return close(roots, { confirmed: false, reason: "close" });
      },
      send(id, message) {
        const entry = find(id);
        if (!entry) return false;
        for (const listener of entry.listeners) listener(message);
        return true;
      },
      saveSession: key => Storage.setItem(key, JSON.stringify(snapshot())),
      async restoreSession(key) {
        const raw = await Storage.getItem(key);
        if (!raw) return 0;
        try { return restore(JSON.parse(raw)); }
        catch { return 0; }
      },
    };
    hosts.set(manager, host);
    return manager;
  }

  const host: Host = {
    entries, bind,
    mount(snapshot) {
      if (root) throw new Error("WindowManager already has a provider");
      root = snapshot;
      disposed = false;
      return () => {
        disposed = true;
        root = undefined;
        const all = [...current()];
        finish(new Set(all), all, { confirmed: false, reason: "disposed" });
      };
    },
    registerScope(id) {
      scopes.add(id);
      return () => {
        scopes.delete(id);
        const children = current().filter(entry => entry.info.parentId === id);
        finish(family(children), children, { confirmed: false, reason: "parentClose" });
      };
    },
    nativeClosed(entry) {
      if (find(entry.info.id) === entry) finish(family([entry]), [entry], { confirmed: false, reason: "close" });
    },
  };
  return bind();
}

/** Captures the caller's data, locale, theme and route, not its native window or feedback queues. */
export function useWindowManager(): WindowManager {
  const manager = ManagerContext();
  if (!manager) throw new Error("useWindowManager requires WindowManagerProvider");
  return hosts.get(manager)!.bind(captureContext(), useWindowContext()?.id);
}

export interface WindowManagerProviderProps extends TailwindProps {
  manager?: WindowManager;
  children?: JSX.Element;
}

function WindowScene(props: { entry: Entry; host: Host; root: ContextSnapshot; manager: WindowManager }) {
  const { entry, host, manager } = props;
  const { id, parentId } = entry.info;
  const content = () => (
    <WindowScope id={id} parent={parentId ?? undefined} kind={entry.options.kind}>
      <FeedbackProvider><OverlayProvider>{entry.render()}</OverlayProvider></FeedbackProvider>
    </WindowScope>
  );
  const requestClose = () => { void manager.close(id); };
  return (
    <ContextBridge snapshot={entry.source ?? props.root}>
      {supportsNativeWindow ? (
        <Window {...entry.options} onClosePress={requestClose}
          onOpenChange={event => { if (!event.open) host.nativeClosed(entry); }}>
          {content()}
        </Window>
      ) : (
        <Dialog open title={entry.options.title ?? entry.info.name} onCancel={requestClose}>
          {content()}
        </Dialog>
      )}
    </ContextBridge>
  );
}

function WindowScenes(props: { host: Host; root: ContextSnapshot; manager: WindowManager }) {
  return (
    <Each of={props.host.entries()} key={(entry: Entry) => entry}>
      {entry => <WindowScene entry={entry()} host={props.host} root={props.root} manager={props.manager} />}
    </Each>
  );
}

/** Mount outside the application's windows so detached scenes outlive their source pages. */
export function WindowManagerProvider(source: WindowManagerProviderProps) {
  const props = useProviderStyles("WindowManagerProvider", source);
  const manager = props.manager ?? createWindowManager();
  const host = hosts.get(manager)!;
  const root = captureContext();
  cleanup(host.mount(root));
  return (
    <ManagerContext.Provider value={manager}>
      <WindowRegistrationContext.Provider value={host.registerScope}>
        <StyledContent source={props}>{props.children}</StyledContent>
        <WindowScenes host={host} root={root} manager={manager} />
      </WindowRegistrationContext.Provider>
    </ManagerContext.Provider>
  );
}
