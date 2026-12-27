import { batch, signal, untracked } from "nsh";
import type { StateStorage } from "../foundation/platform-context";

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

export interface WindowSession {
  version: 1;
  windows: { name: string; id: string; params?: unknown; parentId: string | null }[];
}

export interface WindowPolicy {
  name: string;
  multiple?: boolean;
  group?: string;
  modal?: boolean;
  restore?: (params: unknown) => boolean;
}

export interface WindowRegistryOptions {
  exists?: (id: string) => boolean;
  focus?: (id: string) => void;
  storage: Pick<StateStorage, "getItem" | "setItem">;
}

interface OpenOptions {
  id?: string;
  parent?: string | null;
  group?: string;
  modal?: boolean;
}

type Handle = ManagedWindow<unknown, unknown>;
interface Entry {
  info: ManagedWindowInfo;
  handle: Handle;
  guards: Set<Guard>;
  listeners: Set<Listener>;
  finish(result: WindowResult<unknown>): void;
}

// Copy plain JSON only. A cyclic object or a live callback invalidates just this record.
function copyParams(value: unknown, parents = new Set<object>()): unknown {
  if (value === null || typeof value === "string" || typeof value === "boolean" || Number.isFinite(value)) return value;
  if (typeof value !== "object" || parents.has(value)) throw new Error("Expected JSON window parameters");
  parents.add(value);
  try {
    if (Array.isArray(value)) return Array.from(value, item => copyParams(item, parents));
    const prototype = Object.getPrototypeOf(value);
    if (prototype !== null && prototype !== Object.prototype) throw new Error("Expected plain window parameters");
    return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, copyParams(item, parents)]));
  } finally {
    parents.delete(value);
  }
}

/** One logical window tree. Presentation and source contexts belong to the caller. */
export function createWindowRegistry(options: WindowRegistryOptions) {
  const entries = signal<readonly Entry[]>([]);
  const current = () => untracked(entries);
  const find = (id: string) => current().find(entry => entry.info.id === id);
  const policies = new Map<string, WindowPolicy>();
  const scopes = new Set<string>();
  const exists = (id: string) => !!find(id) || scopes.has(id) || !!options.exists?.(id);
  const closing = new Set<Entry>();
  let sequence = 0;
  let disposed = false;
  let generation = 0;

  function register(policy: WindowPolicy) {
    if (!policy.name.trim()) throw new Error("A managed window needs a name");
    const known = policies.get(policy.name);
    if (known && known !== policy) throw new Error("Duplicate window definition: " + policy.name);
    policies.set(policy.name, policy);
  }

  function focus(id: string) {
    const entry = find(id);
    if (!entry) return false;
    if (options.focus) options.focus(id);
    else if (current().at(-1) !== entry) entries.set([...current().filter(item => item !== entry), entry]);
    return true;
  }

  // Focus can reorder siblings and parents. Always settle descendants first.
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
    batch(() => {
      entries.set(current().filter(entry => !targets.has(entry)));
      for (const entry of targets) {
        entry.guards.clear();
        entry.listeners.clear();
        entry.finish(roots.includes(entry) ? result : { confirmed: false, reason: "parentClose" });
      }
    });
  }

  async function close(roots: Entry[], result: WindowResult<unknown>): Promise<boolean> {
    if (roots.some(entry => !current().includes(entry))) return false;
    const targets = family(roots);
    for (const entry of targets) if (closing.has(entry)) return false;
    for (const entry of targets) closing.add(entry);
    try {
      for (const entry of targets) {
        const reason = !roots.includes(entry) ? "parentClose" : result.confirmed ? "confirm" : "close";
        for (const guard of entry.guards) {
          if (!await guard(reason)) return false;
          // A host may forcibly close any descendant while a guard is pending.
          for (const target of targets) if (!current().includes(target)) return false;
        }
      }
      finish(targets, roots, result);
      return true;
    } catch {
      return false;
    } finally {
      for (const entry of targets) closing.delete(entry);
    }
  }

  function open<P, R>(
    name: string, params: P, request: OpenOptions = {}, prepare?: (handle: ManagedWindow<P, R>) => void,
  ): ManagedWindow<P, R> {
    if (disposed) throw new Error("WindowManagerProvider is unmounted");
    const policy = policies.get(name);
    if (!policy) throw new Error("Unknown window definition: " + name);
    const { id: requested, parent } = request;
    const existing = policy.multiple ? (requested ? find(requested) : undefined)
      : current().find(entry => entry.info.name === name);
    if (existing?.info.name === name) {
      focus(existing.info.id);
      return existing.handle as ManagedWindow<P, R>;
    }
    let id = requested ?? name;
    if (requested === undefined && policy.multiple) {
      do { id = name + "-" + ++sequence; } while (exists(id));
    }
    if (!id.trim() || exists(id)) throw new Error("Invalid or duplicate window id: " + id);
    const owner = parent ? find(parent) : undefined;
    if (parent === id || (owner && closing.has(owner)) || current().some(item => item.info.parentId === id)) {
      throw new Error("Invalid window parent or shadowed window id: " + id);
    }
    if (parent != null && !exists(parent)) throw new Error("Missing parent window: " + parent);
    const info: ManagedWindowInfo = {
      id, name, parentId: parent ?? null, group: request.group ?? policy.group, modal: request.modal ?? !!policy.modal,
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
      info, handle, guards, listeners,
      finish: value => resolve(value as WindowResult<R>),
    };
    prepare?.(handle);
    entries.set([...current(), entry]);
    return handle;
  }

  function snapshot(): WindowSession {
    const windows: WindowSession["windows"] = [];
    for (const { info, handle } of current()) {
      const validate = policies.get(info.name)?.restore;
      if (!validate || info.modal) continue;
      try {
        const params = handle.params === undefined ? undefined : copyParams(handle.params);
        if (validate(params)) windows.push({ name: info.name, id: info.id, parentId: info.parentId, params });
      } catch {
        // A bad parameter must not prevent saving the other workspaces.
      }
    }
    return { version: 1, windows };
  }

  function restore(session: unknown, prepare?: (handle: Handle) => void) {
    const saved = session as Partial<WindowSession> | null;
    if (disposed || saved?.version !== 1 || !Array.isArray(saved.windows)) return 0;
    let restored = 0;
    let pending = saved.windows;
    while (pending.length) {
      const deferred: WindowSession["windows"] = [];
      for (const item of pending) {
        if (!item || typeof item.name !== "string" || typeof item.id !== "string" || !item.id.trim()) continue;
        if (exists(item.id)) continue;
        if (item.parentId !== null && typeof item.parentId !== "string") continue;
        const policy = policies.get(item.name);
        if (!policy?.restore || policy.modal) continue;
        if (!policy.multiple && current().some(entry => entry.info.name === item.name)) continue;
        if (item.parentId !== null && !exists(item.parentId)) {
          deferred.push(item);
          continue;
        }
        try {
          const params = item.params === undefined ? undefined : copyParams(item.params);
          if (!policy.restore(params)) continue;
          open(item.name, params, { id: item.id, parent: item.parentId }, prepare);
          restored++;
        } catch {
          // Invalid records and removed schemas are isolated from the rest of the session.
        }
      }
      if (deferred.length === pending.length) break;
      pending = deferred;
    }
    return restored;
  }

  return {
    register, open, focus, snapshot, restore,
    windows: () => entries().map(entry => entry.info),
    handles: () => entries().map(entry => entry.handle),
    close(id: string) {
      return find(id)?.handle.close() ?? Promise.resolve(false);
    },
    closeAll(group?: string) {
      const roots = current().filter(entry => group === undefined || entry.info.group === group);
      return close(roots, { confirmed: false, reason: "close" });
    },
    send(id: string, message: unknown) {
      const entry = find(id);
      if (!entry) return false;
      for (const listener of entry.listeners) listener(message);
      return true;
    },
    saveSession: (key: string) => options.storage.setItem(key, JSON.stringify(snapshot())),
    async restoreSession(key: string, prepare?: (handle: Handle) => void) {
      const started = generation;
      const raw = await options.storage.getItem(key);
      if (!raw || started !== generation) return 0;
      try { return restore(JSON.parse(raw), prepare); }
      catch { return 0; }
    },
    registerScope(id: string) {
      if (find(id)) return () => {};
      scopes.add(id);
      return () => {
        if (!scopes.delete(id)) return;
        const children = current().filter(entry => entry.info.parentId === id);
        finish(family(children), children, { confirmed: false, reason: "parentClose" });
      };
    },
    hostClosed(handle: Handle) {
      const entry = find(handle.id);
      if (entry?.handle === handle) finish(family([entry]), [entry], { confirmed: false, reason: "close" });
    },
    mount() {
      disposed = false;
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      generation++;
      scopes.clear();
      const all = [...current()];
      finish(family(all), all, { confirmed: false, reason: "disposed" });
    },
  };
}
