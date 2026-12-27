import { batch, cleanup, signal, untracked } from "nsh";

export type TaskOutcome<T> =
  | { status: "completed"; value: T }
  | { status: "failed"; error: unknown }
  | { status: "cancelled" };

export type TaskStatus = "queued" | "running" | "cancelling" | TaskOutcome<unknown>["status"];

export interface TaskContext {
  signal: AbortSignal;
  /** Starts at 1. Each retry gets a new signal and a new attempt number. */
  attempt: number;
  reportProgress(percent: number): void;
}

export interface BackgroundTask<T = unknown> {
  readonly id: number;
  readonly label: string;
  status(): TaskStatus;
  progress(): number | undefined;
  attempt(): number;
  error(): unknown;
  /** Resolves once for the current attempt, including cancellation and failure. */
  done(): Promise<TaskOutcome<T>>;
  cancel(): boolean;
  retry(): boolean;
  dismiss(): boolean;
}

export interface TaskCenterOptions {
  concurrency?: number;
}

export function createTaskCenter(options: TaskCenterOptions = {}) {
  const concurrency = options.concurrency ?? 3;
  if (!Number.isSafeInteger(concurrency) || concurrency < 1) {
    throw new RangeError("Task concurrency must be a positive integer");
  }
  const tasks = signal<readonly BackgroundTask[]>([]);
  const queue = new Set<() => Promise<void>>();
  let active = 0;
  let nextId = 0;
  let disposed = false;

  function drain() {
    while (!disposed && active < concurrency && queue.size) {
      const start = queue.values().next().value!;
      queue.delete(start);
      active++;
      void start().finally(() => {
        active--;
        drain();
      });
    }
  }

  function run<T>(label: string, work: (context: TaskContext) => T | Promise<T>): BackgroundTask<T> {
    if (disposed) throw new Error("Task center is disposed");
    const status = signal<TaskStatus>("queued");
    const progress = signal<number | undefined>(undefined);
    const attempt = signal(0);
    const error = signal<unknown>(undefined);
    let controller: AbortController | undefined;
    let removed = false;
    let done: Promise<TaskOutcome<T>>;
    let resolve: (value: TaskOutcome<T>) => void;

    function finish(outcome: TaskOutcome<T>) {
      controller = undefined;
      batch(() => {
        if (outcome.status === "completed") progress.set(100);
        if (outcome.status === "failed") error.set(outcome.error);
        status.set(outcome.status);
        resolve(outcome);
      });
    }

    async function start() {
      const request = new AbortController();
      controller = request;
      status.set("running");
      let outcome: TaskOutcome<T>;
      try {
        const value = await work({
          signal: request.signal,
          attempt: untracked(attempt),
          reportProgress(percent) {
            if (controller === request && !request.signal.aborted && Number.isFinite(percent)) {
              progress.set(Math.min(100, Math.max(0, percent)));
            }
          },
        });
        outcome = { status: "completed", value };
      } catch (cause) {
        outcome = { status: "failed", error: cause };
      }
      // Keep the slot until the worker settles, even if it ignores cancellation.
      finish(request.signal.aborted ? { status: "cancelled" } : outcome);
    }

    function enqueue() {
      done = new Promise<TaskOutcome<T>>(complete => { resolve = complete; });
      queue.add(start);
      batch(() => {
        status.set("queued");
        progress.set(undefined);
        error.set(undefined);
        attempt.update(n => n + 1);
      });
      untracked(drain);
    }

    const task: BackgroundTask<T> = {
      id: ++nextId, label, status, progress, attempt, error, done: () => done,
      cancel() {
        if (queue.delete(start)) {
          finish({ status: "cancelled" });
          return true;
        }
        if (!controller || untracked(status) !== "running") return false;
        status.set("cancelling");
        controller.abort();
        return true;
      },
      retry() {
        const current = untracked(status);
        if (removed || disposed || (current !== "failed" && current !== "cancelled")) return false;
        enqueue();
        return true;
      },
      dismiss() {
        if (removed || controller || queue.has(start)) return false;
        removed = true;
        tasks.update(items => items.filter(item => item !== task));
        return true;
      },
    };
    batch(() => {
      tasks.update(items => [...items, task]);
      enqueue();
    });
    return task;
  }

  function dispose() {
    if (disposed) return;
    disposed = true;
    batch(() => {
      for (const task of untracked(tasks)) task.cancel();
      tasks.set([]);
    });
  }

  return { run, tasks: () => tasks(), dispose };
}

export type TaskCenter = ReturnType<typeof createTaskCenter>;

export function useTaskCenter(options?: TaskCenterOptions) {
  const center = createTaskCenter(options);
  cleanup(center.dispose);
  return center;
}
