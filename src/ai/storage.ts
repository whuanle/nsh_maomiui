import { ensure, type Store, type Task, type Target } from "./core.ts";

export function memoryStore(): Store {
  const data = new Map<string, string>();
  return {
    async read(k) {
      return data.get(k) ?? null;
    },
    async write(k, v) {
      data.set(k, v);
    },
    async remove(k) {
      data.delete(k);
    },
    async keys(p) {
      return Array.from(data.keys()).filter((k) => k.startsWith(p));
    },
  };
}

export interface KeyValue {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
  removeItem(key: string): Promise<void>;
  keys(): Promise<string[]>;
}

export function keyValueStore(driver: KeyValue, namespace = "maomi.ai.v1/"): Store {
  return {
    read: (k) => driver.getItem(namespace + k),
    write: (k, v) => driver.setItem(namespace + k, v),
    remove: (k) => driver.removeItem(namespace + k),
    async keys(prefix) {
      return (await driver.keys())
        .filter((k) => k.startsWith(namespace + prefix))
        .map((k) => k.slice(namespace.length));
    },
  };
}

export function partition(t: Target): string {
  return [t.scope, t.surface, t.resource].map(encodeURIComponent).join("/") + "/";
}
const threadKey = (t: Target, threadId: string) => partition(t) + "thread/" + encodeURIComponent(threadId) + "/";
export const taskKey = (t: Task) => threadKey(t, t.threadId) + String(t.started).padStart(16, "0") + "-" + t.id;

export function createHistory(store: Store) {
  async function read(key: string): Promise<Task | undefined> {
    const value = await store.read(key);
    if (value === null) return;
    const task: Task = JSON.parse(value);
    ensure(taskKey(task) === key, "invalid_archive");
    if (task.status === "running" || task.status === "waiting") {
      task.status = task.pending && task.pending.effect !== "read" ? "unknown" : "incomplete";
      for (const part of task.parts) {
        if (part.kind === "approval" && part.text === "pending") part.text = "cancelled";
        if (part.started !== undefined && part.text === "running")
          part.text = task.pending ? "unknown" : "cancelled";
      }
      task.error = task.status === "unknown" ? "verify_operation" : "interrupted";
    }
    return task;
  }
  const branchKey = (target: Target, id: string) => partition(target) + "branch/" + encodeURIComponent(id);
  // Keep one canonical copy of each receipt. Ancestor reads stop at the selected turn.
  async function lineage(target: Target, thread: string) {
    const keys: string[] = [];
    const seen = new Set<string>();
    let ceiling = "";
    for (;;) {
      ensure(!seen.has(thread), "invalid_branch");
      seen.add(thread);
      const prefix = threadKey(target, thread);
      for (const k of await store.keys(prefix)) {
        if (!ceiling || k.slice(prefix.length) < ceiling) keys.push(k);
      }
      const link = await store.read(branchKey(target, thread));
      if (!link) break;
      const parent = JSON.parse(link);
      ensure(typeof parent.threadId === "string" && typeof parent.before === "string", "invalid_branch");
      thread = parent.threadId;
      if (!ceiling || parent.before < ceiling) ceiling = parent.before;
    }
    return keys.sort((a, b) => a.split("/").at(-1)!.localeCompare(b.split("/").at(-1)!));
  }
  return {
    async family(target: Target, threadId: string, archiveKey: string) {
      const prefix = branchKey(target, "");
      const parents = new Map<string, { threadId: string; created: number }>();
      for (const key of await store.keys(prefix)) {
        const raw = await store.read(key);
        if (!raw) continue;
        const link = JSON.parse(raw);
        if (link.archiveKey === archiveKey) parents.set(decodeURIComponent(key.slice(prefix.length)), link);
      }
      function root(id: string) {
        const visited = new Set<string>();
        while (parents.has(id)) {
          ensure(!visited.has(id), "invalid_branch");
          visited.add(id);
          id = parents.get(id)!.threadId;
        }
        return id;
      }
      const first = root(threadId);
      return [
        first,
        ...Array.from(parents.keys())
          .filter((k) => root(k) === first)
          .sort((a, b) => parents.get(a)!.created - parents.get(b)!.created),
      ];
    },
    async anchor(target: Target, threadId: string, taskId: string, include: boolean) {
      const keys = await lineage(target, threadId);
      const key = keys.find((k) => k.endsWith("-" + taskId));
      ensure(key, "missing_turn");
      const task = await read(key);
      ensure(task && task.id === taskId, "missing_turn");
      const before = key.split("/").at(-1)! + (include ? "~" : "");
      return {
        task,
        key,
        save: (next: string, created: number) =>
          store.write(
            branchKey(target, next),
            JSON.stringify({ threadId, before, taskId, created, archiveKey: task.profileId })
          ),
      };
    },
    /** Archive reads are pure. No live binding or tool registry required. */
    async page(target: Target, thread: string, before?: string, limit = 30) {
      ensure(Number.isSafeInteger(limit) && limit > 0 && limit <= 200, "invalid_page");
      const all = await lineage(target, thread);
      const keys = before ? all.slice(0, Math.max(0, all.indexOf(before))) : all;
      const selected = keys.slice(-limit);
      const items = (await Promise.all(selected.map(read))).filter((x): x is Task => !!x);
      return { items, before: keys.length > limit ? selected[0] : undefined };
    },
    async threads(target: Target) {
      const prefix = partition(target) + "thread/";
      const latest = new Map<string, string>();
      for (const key of await store.keys(prefix)) {
        const [id, stamp] = key.slice(prefix.length).split("/");
        if (stamp && stamp > (latest.get(id) ?? "")) latest.set(id, stamp);
      }
      return Array.from(latest)
        .sort((a, b) => b[1].localeCompare(a[1]))
        .map(([id]) => decodeURIComponent(id));
    },
    draft(target: Target, thread: string, editor = "main") {
      const key = partition(target) + "draft/" + encodeURIComponent(thread) + "/" + encodeURIComponent(editor);
      return { load: () => store.read(key), save: (s: string) => (s ? store.write(key, s) : store.remove(key)) };
    },
    async unresolved(target: Target) {
      const items: Task[] = [];
      for (const key of await store.keys(partition(target) + "thread/")) {
        const task = await read(key);
        if (task && (task.status === "unknown" || task.unconfirmed?.length)) items.push(task);
      }
      return items;
    },
  };
}
