import { createComposer, type ComposerOptions, type ComposerController } from "./composer";
export * from "./composer";
import { batch, signal, Storage } from "nsh";
import { createServiceToken, type TaskCenter } from "maomi-ui/runtime";
import {
  AgentError,
  createAgentRuntime,
  keyValueStore,
  type AgentRuntime,
  type Context,
  type Handle,
  type MessageExtras,
  type Options,
  type Permission,
  type Profile,
  type Target,
  type Task,
} from "./ai/index.ts";

export const agentService = createServiceToken<AgentRuntime>("maomi.ai");
export function createNshRuntime(options: Options = {}) {
  return createAgentRuntime({ store: keyValueStore(Storage), ...options });
}

/** Work owns cancellation. A bridge can post progress without retaining any views. */
export async function background<T>(
  center: TaskCenter,
  label: string,
  context: Context,
  execute: (signal: AbortSignal, progress: (fraction: number) => void) => Promise<T>
): Promise<T> {
  if (context.signal.aborted) throw new AgentError("cancelled");
  const task = center.run(label, (worker) =>
    execute(worker.signal, (p) => {
      worker.reportProgress(p * 100);
      context.progress(p);
    })
  );
  const cancel = () => task.cancel();
  context.signal.addEventListener("abort", cancel, { once: true });
  try {
    const result = await task.done();
    if (result.status === "failed") throw result.error;
    if (result.status === "cancelled") throw new AgentError("cancelled");
    return result.value;
  } finally {
    context.signal.removeEventListener("abort", cancel);
  }
}

export function createApprovalQueue() {
  const pending = signal<Permission[]>([]);
  const actions = new Map<string, (approved: boolean) => void>();
  function approve(p: Permission, signal: AbortSignal) {
    if (signal.aborted) return Promise.resolve(false);
    return new Promise<boolean>((resolve) => {
      const abort = () => finish(false);
      function finish(approved: boolean) {
        signal.removeEventListener("abort", abort);
        actions.delete(p.operationId);
        pending.update((items) => items.filter((item) => item.operationId !== p.operationId));
        resolve(approved);
      }
      actions.set(p.operationId, finish);
      signal.addEventListener("abort", abort, { once: true });
      pending.update((items) => [...items, p]);
    });
  }
  return { approve, pending: () => pending(), decide: (id: string, value: boolean) => actions.get(id)?.(value) };
}
export interface ChatRow {
  id: string;
  task: () => Task;
}
export interface ViewOptions extends Target {
  target: string;
  threadId: string;
  profile: Profile;
  editor?: string;
  composer?: ComposerOptions;
  onError?: (error: unknown) => void;
}
function bindThread(engine: AgentRuntime, source: ViewOptions) {
  const config = { ...source };
  const rows = signal<ChatRow[]>([]);
  const draft = signal("");
  const busy = signal(false);
  const loading = signal(false);
  const error = signal("");
  const drafts = engine.history.draft(config, config.threadId, config.editor);
  let cursor: string | undefined;
  let loaded = false,
    disposed = false,
    edited = false;
  let active: Handle | undefined, unsubscribe: (() => void) | undefined;
  let timer: ReturnType<typeof setTimeout> | undefined;
  function report(e: unknown) {
    if (!disposed) error.set(e instanceof AgentError ? e.message : "storage_failed");
    config.onError?.(e);
  }
  async function loadBefore() {
    if (disposed || loading() || (loaded && !cursor)) return;
    loading.set(true);
    try {
      const result = await engine.history.page(config, config.threadId, cursor);
      if (disposed) return;
      const ids = new Set(rows().map((t) => t.id));
      rows.update((list) => [
        ...result.items.filter((t) => !ids.has(t.id)).map((t) => ({ id: t.id, task: () => t })),
        ...list,
      ]);
      cursor = result.before;
      loaded = true;
    } catch (e) {
      report(e);
    } finally {
      if (!disposed) loading.set(false);
    }
  }
  const ready = Promise.all([
    loadBefore(),
    drafts
      .load()
      .then((s) => {
        if (!disposed && !edited && s) draft.set(s);
      })
      .catch(report),
  ]);
  function saveDraft() {
    if (timer !== undefined) clearTimeout(timer);
    timer = undefined;
    void drafts.save(draft()).catch(report);
  }
  function edit(value: string) {
    edited = true;
    draft.set(value);
    if (timer !== undefined) clearTimeout(timer);
    timer = setTimeout(saveDraft, 250);
  }
  function send(value = draft(), confirmChanges = false, extras?: MessageExtras) {
    if (disposed || busy() || (!value.trim() && !extras?.files.length)) return;
    let h: Handle;
    try {
      h = engine.start({
        target: config.target,
        prompt: value,
        confirmChanges,
        extras,
        threadId: config.threadId,
        profile: config.profile,
      });
    } catch (e) {
      report(e);
      return;
    }
    if (draft() === value) {
      edited = true;
      draft.set("");
      saveDraft();
    }
    return h;
  }
  const unwatch = engine.observe(config.target, config.threadId, (h) => {
    if (disposed) return;
    const state = signal(h.snapshot());
    unsubscribe?.();
    active = h;
    batch(() => {
      busy.set(true);
      error.set("");
      rows.update((items) => [...items.filter((t) => t.id !== h.id), { id: h.id, task: () => state() }]);
    });
    unsubscribe = h.subscribe((s) => {
      if (!disposed) state.set(s);
    });
    void h.done().then((t) => {
      if (disposed || active !== h) return;
      active = undefined;
      unsubscribe = undefined;
      busy.set(false);
      if (t.error === "storage_failed") error.set(t.error);
    });
  });
  return {
    ready,
    rows: () => rows(),
    draft: () => draft(),
    busy: () => busy(),
    loading: () => loading(),
    error: () => error(),
    edit,
    send,
    stop: () => active?.cancel(),
    loadBefore,
    dispose() {
      if (timer !== undefined) saveDraft();
      disposed = true;
      unwatch();
      unsubscribe?.();
    },
  };
}
export type ChatView = ReturnType<typeof bindChatView>;
export function canRevise(task: Task) {
  return !task.pending && !task.unconfirmed?.length && !["running", "waiting", "unknown"].includes(task.status);
}
export function canRetry(task: Task) {
  return canRevise(task) && !task.receipts.some((r) => r.effect !== "read" || r.source === "server");
}
export function bindChatView(engine: AgentRuntime, source: ViewOptions) {
  const config = { ...source };
  const ids = signal([config.threadId]);
  const threadId = signal(config.threadId);
  const current = signal(bindThread(engine, config));
  const sessions = new Map<string, ComposerController>();
  function session(id: string) {
    if (!sessions.has(id)) sessions.set(id, createComposer(config.composer));
    return sessions.get(id)!;
  }
  const editor = signal(session(config.threadId));
  function cancelEdit() {
    if (!revision()) return;
    editor().dispose();
    batch(() => {
      revision.set(undefined);
      editor.set(session(threadId()));
    });
  }
  const switching = signal(false);
  const failure = signal("");
  const revision = signal<{ task: Task; value: string } | undefined>(undefined);
  let disposed = false;
  const busy = () => switching() || current().busy();
  const supported = config.profile.historyMode !== "server";
  const family =
    config.profile.archiveKey && supported
      ? engine.history
          .family(config, config.threadId, config.profile.archiveKey)
          .then((list) => {
            if (!disposed) ids.update((exists) => Array.from(new Set([...list, ...exists])));
          })
          .catch((error) => {
            if (!disposed) failure.set("storage_failed");
            config.onError?.(error);
          })
      : Promise.resolve();
  const last = () => current().rows().at(-1)?.task();
  function edit(value: string) {
    const form = revision();
    if (form) revision.set({ ...form, value });
    else current().edit(value);
  }
  function beginEdit(task: Task) {
    if (busy() || disposed || !supported || !canRevise(task) || last()?.id !== task.id) return;
    if (revision()) return;
    editor().close();
    batch(() => {
      editor.set(createComposer(config.composer, task.extras));
      revision.set({ task, value: task.prompt });
    });
  }
  async function change(id: string, submittedEdit = false) {
    current().dispose();
    editor().close();
    if (revision()) editor().dispose(submittedEdit);
    const next = bindThread(engine, { ...config, threadId: id });
    batch(() => {
      revision.set(undefined);
      if (!ids().includes(id)) ids.update((list) => [...list, id]);
      current.set(next);
      threadId.set(id);
      editor.set(session(id));
    });
    await next.ready;
    return next;
  }
  async function transition(work: () => Promise<void>) {
    if (disposed || busy()) return;
    failure.set("");
    switching.set(true);
    try {
      await work();
    } catch (e) {
      if (!disposed) failure.set(e instanceof AgentError ? e.message : "storage_failed");
      config.onError?.(e);
    } finally {
      if (!disposed) switching.set(false);
    }
  }
  function switchTo(id: string) {
    if (id !== threadId() && ids().includes(id))
      return transition(async () => {
        await change(id);
      });
  }
  function branch(task: Task, prompt?: string, extras = task.extras, submittedEdit = false) {
    if (
      !supported ||
      !canRevise(task) ||
      (prompt === undefined ? task.status !== "completed" : !prompt.trim() && !extras?.files.length)
    )
      return;
    return transition(async () => {
      const id = await engine.branch(
        config.target,
        config.profile,
        threadId(),
        task.id,
        prompt === undefined ? "continue" : "revise"
      );
      if (disposed) return;
      const next = await change(id, submittedEdit);
      if (!disposed && prompt !== undefined) next.send(prompt, true, extras);
    });
  }
  const draft = () => revision()?.value ?? current().draft();
  function send(value = draft()) {
    if (disposed || busy()) return;
    const form = revision();
    if (editor().blocked()) return;
    const extras = editor().extras(value);
    if (form) {
      if (form.task.id === last()?.id) void branch(form.task, value, extras, true);
      return;
    }
    failure.set("");
    const handle = current().send(value, false, extras);
    if (handle) editor().reset();
    return handle;
  }
  return {
    ready: Promise.all([current().ready, family]),
    rows: () => current().rows(),
    draft,
    busy,
    edit,
    send,
    beginEdit,
    supported,
    editing: () => !!revision(),
    cancelEdit,
    composer: () => editor(),
    threadId: () => threadId(),
    versions: () => ids(),
    switchTo,
    retry: (task: Task) => (canRetry(task) ? branch(task, task.prompt) : undefined),
    branch: (task: Task) => branch(task),
    loading: () => switching() || current().loading(),
    error: () => failure() || current().error(),
    stop: () => current().stop(),
    loadBefore: () => current().loadBefore(),
    dispose() {
      disposed = true;
      current().dispose();
      if (revision()) editor().dispose();
      for (const c of sessions.values()) c.dispose();
      sessions.clear();
    },
  };
}
