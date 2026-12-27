import { batch, cleanup, effect, lifecycle, signal, Storage, type StorageChangeEvent, type StorageModule } from "nsh";

export type StateStorage = Pick<StorageModule, "getItem" | "setItem" | "removeItem">
  & Partial<Pick<StorageModule, "on">>;

export interface PersistenceOptions<T> {
  version?: number;
  debounce?: number;
  storage?: StateStorage;
  /** Apply a change from other subscribers when there are no unsaved local edits. */
  sync?: boolean;
  validate?: (value: unknown) => boolean;
  migrate?: (value: unknown, previousVersion: number) => T;
  /** Select serializable fields. Supply merge to fill omitted fields at startup. */
  select?: (value: T) => unknown;
  merge?: (saved: unknown, current: T) => T;
}

export interface PersistentState<T> {
  value(): T;
  ready(): boolean;
  dirty(): boolean;
  error(): unknown;
  readonly loaded: Promise<void>;
  set(value: T): void;
  update(change: (previous: T) => T): void;
  flush(): Promise<boolean>;
  reload(): Promise<boolean>;
  reset(): Promise<boolean>;
  dispose(): Promise<boolean>;
}

type Receiver = (raw: string | null) => void;
interface Channel {
  users: Set<Receiver>;
  tail: Promise<void>;
}

// Separate roots of the same engine do not receive Storage's external events.
// Serialize their writes and broadcast only committed values.
const channels = new WeakMap<StateStorage, Map<string, Channel>>();

export function createPersistentState<T>(key: string, initial: T, options: PersistenceOptions<T> = {}): PersistentState<T> {
  const storage = options.storage ?? Storage;
  const version = options.version ?? 1;
  const debounce = options.debounce ?? 150;
  if (!key || !Number.isSafeInteger(version) || version < 0 || !Number.isFinite(debounce) || debounce < 0) {
    throw new RangeError("Invalid persistence key, version or debounce");
  }
  const byKey = channels.get(storage) ?? new Map<string, Channel>();
  channels.set(storage, byKey);
  const channel = byKey.get(key) ?? { users: new Set<Receiver>(), tail: Promise.resolve() };
  byKey.set(key, channel);

  const value = signal(initial);
  const ready = signal(false);
  const dirty = signal(false);
  const error = signal<unknown>(null);
  let revision = 0;
  let removed = false;
  let timer: number | undefined;
  let writing: { revision: number; done: Promise<boolean> } | undefined;
  let disposal: Promise<boolean> | undefined;

  function schedule() {
    if (timer !== undefined) clearTimeout(timer);
    timer = setTimeout(() => { void flush(); }, debounce);
  }

  function edit(next: T, remove = false) {
    if (disposal) return;
    revision++;
    removed = remove;
    schedule();
    batch(() => {
      dirty.set(true);
      value.set(next);
    });
  }

  function read(raw: string | null): boolean {
    let data = initial;
    let migrated = false;
    try {
      if (raw !== null) {
        const saved = JSON.parse(raw);
        if (!Number.isSafeInteger(saved?.version) || saved.version < 0 || !Object.hasOwn(saved, "value")) {
          throw new Error("Invalid saved state: " + key);
        }
        if (saved.version === version) {
          data = options.merge ? options.merge(saved.value, value()) : saved.value;
        } else if (saved.version < version && options.migrate) {
          data = options.migrate(saved.value, saved.version);
          migrated = true;
        } else {
          throw new Error("Unsupported saved state version: " + key);
        }
        if (options.validate && !options.validate(data)) throw new Error("Invalid saved value: " + key);
      }
    } catch (cause) {
      error.set(cause);
      return false;
    }
    batch(() => {
      error.set(null);
      if (migrated) edit(data);
      else value.set(data);
    });
    return true;
  }

  function receive(raw: string | null) {
    if (options.sync === false || dirty() || disposal) return;
    revision++;
    read(raw);
  }

  channel.users.add(receive);
  const unsubscribe = options.sync === false ? undefined : storage.on?.("change", (event: StorageChangeEvent) => {
    if (event.key == null || event.key === key) receive(event.value ?? null);
  });

  async function reload() {
    if (disposal || dirty()) return false;
    const request = ++revision;
    try {
      await channel.tail;
      const raw = await storage.getItem(key);
      return request === revision && !disposal && read(raw);
    } catch (cause) {
      if (request === revision && !disposal) error.set(cause);
      return false;
    }
  }

  function flush(): Promise<boolean> {
    if (timer !== undefined) clearTimeout(timer);
    if (!dirty()) return Promise.resolve(true);
    if (writing?.revision === revision) return writing.done;
    const request = revision;
    let raw: string | null = null;
    try {
      if (!removed) {
        const data = options.select ? options.select(value()) : value();
        if (data === undefined || typeof data === "function" || typeof data === "symbol") {
          throw new TypeError("State must be JSON serializable: " + key);
        }
        raw = JSON.stringify({ version, value: data });
      }
    } catch (cause) {
      error.set(cause);
      return Promise.resolve(false);
    }
    const done = channel.tail.then(async () => {
      try {
        if (raw === null) await storage.removeItem(key);
        else await storage.setItem(key, raw);
      } catch (cause) {
        if (request === revision) error.set(cause);
        return false;
      } finally {
        if (writing?.revision === request) writing = undefined;
      }
      if (request === revision) {
        batch(() => {
          error.set(null);
          dirty.set(false);
        });
      }
      for (const notify of channel.users) if (notify !== receive) notify(raw);
      return true;
    });
    channel.tail = done.then(() => undefined, () => undefined);
    writing = { revision: request, done };
    return done;
  }

  const loaded = reload().then(() => ready.set(true));
  return {
    value, ready, loaded, dirty, error, flush, reload,
    set: next => edit(next),
    update: change => edit(change(value())),
    reset() {
      edit(initial, true);
      return flush();
    },
    dispose() {
      if (disposal) return disposal;
      unsubscribe?.();
      channel.users.delete(receive);
      disposal = flush().finally(() => {
        if (!channel.users.size && byKey.get(key) === channel) byKey.delete(key);
      });
      return disposal;
    },
  };
}

/** Owned by the current component. Backgrounding and teardown bypass debounce. */
export function usePersistentState<T>(key: string, initial: T, options?: PersistenceOptions<T>) {
  const state = createPersistentState(key, initial, options);
  effect(() => {
    if (lifecycle() === "background") void state.flush();
  });
  cleanup(() => { void state.dispose(); });
  return state;
}
