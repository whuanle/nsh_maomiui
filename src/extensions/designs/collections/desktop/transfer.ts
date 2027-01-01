import { batch, cleanup, computed, signal } from "nsh";
import { createTaskCenter, moveItem, type TaskContext, type TaskOutcome, type TaskStatus } from "maomi-ui";

export type TransferStatus = TaskStatus | "paused";
export interface TransferWork extends Pick<TaskContext, "signal" | "attempt"> {
  /** Call between chunks. Paused workers yield until resumed or cancelled. */
  checkpoint(): Promise<void>;
  /** Absolute confirmed bytes for this attempt, not a percentage or an increment. */
  report(bytes: number): void;
}

export interface TransferRequest {
  name: string;
  total?: number;
  run: (context: TransferWork) => Promise<void>;
}

export interface TransferEntry {
  readonly id: number;
  readonly name: string;
  readonly total?: number;
  status(): TransferStatus;
  bytes(): number;
  speed(): number;
  attempt(): number;
  error(): unknown;
  done(): Promise<TaskOutcome<void>>;
  pause(): boolean;
  resume(): boolean;
  cancel(): boolean;
  retry(): boolean;
}

export interface TransferQueueOptions {
  concurrency?: number;
  onFinish?: (entry: TransferEntry) => void;
}

const terminal = (value: TransferStatus) => value === "completed" || value === "failed" || value === "cancelled";

/** A queue owns its task center. Record order is independent of scheduling order. */
export function createTransferQueue(options: TransferQueueOptions = {}) {
  const center = createTaskCenter({ concurrency: options.concurrency ?? 2 });
  const entries = signal<readonly TransferEntry[]>([]);
  const removed = signal<{ index: number; item: TransferEntry }[]>([]);
  const dismiss = new Map<TransferEntry, () => boolean>();
  let disposed = false;
  const summary = computed(() => {
    let bytes = 0, total = 0, completed = 0, failed = 0, running = 0, unknown = false, speed = 0;
    let paused = 0, queued = 0, cancelled = 0;
    for (const item of entries()) {
      const state = item.status();
      if (state === "failed") failed++;
      if (state === "completed") completed++;
      if (state === "running") { running++; speed += item.speed(); }
      if (state === "cancelled") { cancelled++; continue; }
      if (state === "queued") queued++;
      if (state === "paused") paused++;
      if (item.total === undefined && state !== "completed") unknown = true;
      total += item.total ?? item.bytes();
      bytes += item.bytes();
    }
    const remainingSeconds = !unknown && !paused && !failed && speed > 0
      ? Math.ceil(Math.max(total - bytes, 0) / speed) : undefined;
    return { bytes, total: unknown ? undefined : total, completed, failed, running, speed, paused, queued, cancelled, remainingSeconds };
  });

  function enqueue(request: TransferRequest) {
    if (disposed) throw new Error("Transfer queue disposed");
    const { name, total, run } = request;
    if (total !== undefined && (!Number.isSafeInteger(total) || total < 0)) throw new RangeError("Invalid transfer size");
    const paused = signal(false);
    const bytes = signal(0);
    const rate = signal(0);
    const waiters = new Set<() => void>();
    let started = 0, beforePause = 0;
    const wake = () => { for (const resolve of waiters) resolve(); waiters.clear(); };
    const task = center.run(name, async ({ signal: abort, reportProgress, attempt }) => {
      started = Date.now();
      let active = true;
      abort.addEventListener("abort", wake);
      const checkpoint = async () => {
        while (active && paused() && !abort.aborted) await new Promise<void>(resolve => waiters.add(resolve));
        if (!active || abort.aborted) throw new Error("Transfer cancelled");
      };
      const report = (n: number) => {
        if (disposed || !active || abort.aborted || !Number.isSafeInteger(n) || n < bytes()) return;
        const confirmed = Math.min(total ?? n, n);
        bytes.set(confirmed);
        rate.set(confirmed * 1000 / Math.max(1, Date.now() - started));
        if (total) reportProgress(100 * confirmed / total);
      };
      try {
        await run({ signal: abort, attempt, report, checkpoint });
        await checkpoint();
        if (total !== undefined) report(total);
      } finally {
        active = false;
        paused.set(false);
        abort.removeEventListener("abort", wake);
        wake();
      }
    });
    const observe = () => {
      const attempt = task.attempt();
      void task.done().then(() => {
        if (!disposed && task.attempt() === attempt) options.onFinish?.(entry);
      });
    };
    const entry: TransferEntry = {
      id: task.id, name, total, bytes, done: task.done, error: task.error, attempt: task.attempt, cancel: task.cancel,
      status: () => task.status() === "running" && paused() ? "paused" : task.status(),
      speed: () => entry.status() === "running" ? rate() : 0,
      pause() {
        if (entry.status() !== "running") return false;
        beforePause = Date.now();
        paused.set(true);
        return true;
      },
      resume() {
        if (entry.status() !== "paused") return false;
        started += Date.now() - beforePause;
        paused.set(false);
        wake();
        return true;
      },
      retry() {
        if (disposed || !entries().includes(entry) || !["cancelled", "failed"].includes(entry.status())) return false;
        batch(() => { bytes.set(0); rate.set(0); task.retry(); });
        observe();
        return true;
      },
    };
    dismiss.set(entry, task.dismiss);
    entries.update(items => [...items, entry]);
    observe();
    return entry;
  }

  return {
    enqueue, entries, summary,
    retryFailed() {
      let count = 0;
      for (const item of entries()) if (item.status() === "failed" && item.retry()) count++;
      return count;
    },
    move(from: number, to: number) {
      const items = entries();
      const start = items.findIndex(item => item.id === from);
      const end = items.findIndex(item => item.id === to);
      if (start < 0 || end < 0 || start === end) return false;
      entries.set(moveItem(items, start, end));
      return true;
    },
    /** Remove settled history only. Never touches application files. Retain one undo group. */
    remove(ids: readonly number[]) {
      const selected = new Set(ids);
      const group = entries().map((item, index) => ({ item, index }))
        .filter(({ item }) => selected.has(item.id) && terminal(item.status()));
      if (!group.length) return 0;
      for (const { item } of removed()) {
        dismiss.get(item)?.();
        dismiss.delete(item);
      }
      const records = new Set(group.map(({ item }) => item));
      batch(() => { removed.set(group); entries.update(items => items.filter(item => !records.has(item))); });
      return group.length;
    },
    undoCount: () => removed().length,
    undo() {
      const items = [...entries()];
      const group = removed();
      if (!group.length) return false;
      for (const { index, item } of group) items.splice(index, 0, item);
      batch(() => { removed.set([]); entries.set(items); });
      return true;
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      center.dispose();
      dismiss.clear();
      entries.set([]);
      removed.set([]);
    },
  };
}

export function useTransferQueue(options?: TransferQueueOptions) {
  const queue = createTransferQueue(options);
  cleanup(queue.dispose);
  return queue;
}
