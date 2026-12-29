import { AgentError, copy, ensure, isObject, json, messageExtras, objectSchema, validate } from "./core.ts";
import type {
  Call,
  Completion,
  Dict,
  Exchange,
  Handle,
  HistoryTurn,
  Options,
  Permission,
  Plan,
  Profile,
  Receipt,
  Revision,
  Start,
  Surface,
  Target,
  Task,
  Tool,
} from "./core.ts";
import { createHistory, memoryStore, partition, taskKey } from "./storage.ts";
export * from "./core.ts";
export * from "./storage.ts";

const uuid = () => crypto.randomUUID();
const complete = "fe_complete_task";
const getState = "fe_get_page_state";
const completionSchema = objectSchema({
  status: { type: "string", enum: ["completed", "failed", "needs_input"] },
  kind: { type: "string", minLength: 1 },
  summary: { type: "string", minLength: 1 },
  evidenceCallIds: { type: "array", items: { type: "string" }, maxItems: 64 },
});
const current = (surface: Surface): Revision => {
  const v = surface.revision();
  ensure(typeof v === "string" || Number.isSafeInteger(v), "invalid_revision");
  return v;
};
const errorCode = (error: unknown) => (error instanceof AgentError ? error.message : "execution_failed");
const resourceKey = (t: Target) => "pending/" + encodeURIComponent(t.scope) + "/" + encodeURIComponent(t.resource);

export function createAgentRuntime(options: Options = {}) {
  const store = options.store ?? memoryStore();
  const history = createHistory(store);
  const surfaces = new Map<string, Surface>();
  const locks = new Map<string, Promise<void>>();
  const active = new Map<string, { target: string; handle: Handle }>();
  const watchers = new Map<string, Set<(handle: Handle) => void>>();
  const threads = new Map<string, { profile: string; turns: HistoryTurn[]; parent?: Task["parent"] }>();
  const plans = new Map<string, Plan>();
  let disposed = false;
  let lastTime = 0;
  const diagnostics = (e: unknown) => {
    try {
      options.onError?.(e);
    } catch {
      /* diagnostic only */
    }
  };
  const timeout = options.timeoutMs ?? 300000;
  const limit = options.historyLimit ?? 20;
  const capacity = options.cacheThreads ?? 24;
  ensure(Number.isSafeInteger(capacity) && capacity > 0, "invalid_budget");
  ensure(
    Number.isSafeInteger(timeout) && timeout > 0 && Number.isSafeInteger(limit) && limit > 0,
    "invalid_budget"
  );

  function bindSurface(source: Surface) {
    ensure(!disposed && source.scope && source.resource && source.surface, "invalid_target");
    const names = new Set([complete, getState]);
    const tools = source.tools.map((tool) => {
      ensure(/^[a-zA-Z_][\w-]{0,63}$/.test(tool.name) && !names.has(tool.name), "tool_conflict");
      ensure(
        tool.description.trim() &&
          tool.parameters.type === "object" &&
          ["read", "draft", "write"].includes(tool.effect),
        "invalid_tool"
      );
      names.add(tool.name);
      return { ...tool, parameters: copy(tool.parameters), output: tool.output && copy(tool.output) };
    });
    const id = uuid();
    surfaces.set(id, { ...source, tools });
    return {
      id,
      dispose() {
        surfaces.delete(id);
        for (const task of active.values()) if (task.target === id) task.handle.cancel();
      },
    };
  }

  async function exclusive<T>(key: string, run: () => Promise<T>) {
    const previous = locks.get(key);
    let unlock!: () => void;
    const pending = new Promise<void>((resolve) => {
      unlock = resolve;
    });
    locks.set(key, pending);
    await previous;
    try {
      return await run();
    } finally {
      unlock();
      if (locks.get(key) === pending) locks.delete(key);
    }
  }

  const windowSize = options.compactHistory ? limit + 1 : limit;
  async function recent(identity: Target, threadId: string, profile: Profile, cursor?: string, through?: Task) {
    const turns: HistoryTurn[] = [];
    if (through?.transcript)
      turns.push({ id: through.id, prompt: through.prompt, extras: through.extras, exchanges: through.transcript });
    do {
      const result = await history.page(identity, threadId, cursor, Math.min(200, windowSize + 1));
      turns.unshift(
        ...result.items
          .filter((t) => t.status === "completed" && t.profileId === profile.archiveKey && t.transcript)
          .map((t) => ({ id: t.id, prompt: t.prompt, extras: t.extras, exchanges: t.transcript! }))
      );
      cursor = result.before;
    } while (cursor && turns.length < windowSize);
    return turns.slice(-windowSize);
  }
  type Job = {
    extras?: Start["extras"];
    confirmChanges?: boolean;
    target: string;
    threadId?: string;
    prompt: string;
    profile?: Profile;
    history?: HistoryTurn[];
    direct?: Call;
    plan?: Plan;
    input?: Dict;
  };
  function launch(job: Job): Handle {
    const binding = surfaces.get(job.target);
    ensure(binding && !disposed, "surface_unavailable");
    const surface = binding;
    const { profile, target } = job;
    ensure(!profile?.surface || profile.surface === surface.surface, "surface_mismatch");
    ensure(
      !profile || (Number.isSafeInteger(profile.maxRuns ?? 12) && (profile.maxRuns ?? 12) > 0),
      "invalid_budget"
    );
    const identity: Target = { scope: surface.scope, resource: surface.resource, surface: surface.surface };
    const threadId = job.threadId ?? uuid();
    const extras = messageExtras(job.extras);
    ensure(threadId && (job.prompt.trim() || extras?.files.length), "empty_request");
    const thread = partition(identity) + encodeURIComponent(threadId);
    ensure(!active.has(thread), "thread_busy");
    const cached = threads.get(thread);
    ensure(!cached || cached.profile === profile?.id, "profile_mismatch");
    let prior: HistoryTurn[] = copy(job.history ?? cached?.turns ?? []).slice(-windowSize);
    const tools = new Map(surface.tools.map((t) => [t.name, t]));
    if (surface.readContext && (!profile || !profile.reserved?.(getState)))
      tools.set(getState, {
        name: getState,
        description: "Read the current page state",
        effect: "read",
        parameters: objectSchema(),
        execute: () => ({ ok: true, ...surface.readContext!() }),
      });
    const defs = Array.from(tools.values()).map(({ name, description, parameters }) => {
      ensure(!profile?.reserved?.(name) && name.startsWith(profile?.clientPrefix ?? ""), "reserved_tool");
      return { name, description, parameters };
    });
    if (profile?.taskProtocol)
      defs.push({
        name: complete,
        description: "Finish using current successful evidenceCallIds, or explain missing input.",
        parameters: completionSchema,
      });
    const task: Task = {
      ...identity,
      id: uuid(),
      threadId,
      prompt: job.prompt,
      extras,
      status: "running",
      started: (lastTime = Math.max(Date.now(), lastTime + 1)),
      parts: [],
      receipts: [],
      runs: 0,
    };
    const key = taskKey(task);
    if (cached?.parent) task.parent = copy(cached.parent);
    if (profile?.archiveKey) task.profileId = profile.archiveKey;
    const controller = new AbortController();
    const signal = controller.signal;
    const listeners = new Set<(s: Task) => void>();
    const snapshot = () => copy(task);
    const cancel = () => controller.abort();
    const seen = new Set<string>();
    let changed = false,
      expired = false,
      closed = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let flushTimer: ReturnType<typeof setTimeout> | undefined;
    let checkpoint = 0;
    let writer = Promise.resolve();
    let storageFailed = false;
    function check() {
      ensure(!signal.aborted && !closed && surfaces.has(target), expired ? "timeout" : "cancelled");
    }
    function notify() {
      for (const listener of listeners) {
        try {
          listener(snapshot());
        } catch (e) {
          diagnostics(e);
        }
      }
    }
    function persist() {
      const record = JSON.stringify(task);
      checkpoint = Date.now();
      writer = writer
        .then(() => store.write(key, record))
        .catch((e) => {
          storageFailed = true;
          diagnostics(e);
        });
      return writer;
    }
    function flush() {
      if (flushTimer !== undefined) clearTimeout(flushTimer);
      flushTimer = undefined;
      notify();
    }
    function schedule() {
      if (flushTimer === undefined)
        flushTimer = setTimeout(() => {
          flush();
          if (Date.now() - checkpoint >= 250) void persist();
        }, 16);
    }
    async function waiting<T>(work: () => Promise<T>): Promise<T> {
      task.status = "waiting";
      flush();
      try {
        return await work();
      } finally {
        if (!closed) task.status = "running";
      }
    }
    function finish(result: Completion) {
      ensure(validate(completionSchema, json(result)) && result.summary.trim(), "invalid_completion");
      if (result.status === "completed") {
        const ids = result.evidenceCallIds;
        const valid =
          result.kind === "answer"
            ? !changed && ids.length === 0
            : ids.length > 0 &&
              ids.every((id) => {
                const r = task.receipts.find((x) => x.call.id === id);
                return (
                  !!r &&
                  r.result.ok === true &&
                  r.after === current(surface) &&
                  r.result.readyForCompletion !== false &&
                  !(Array.isArray(r.result.unresolved) && r.result.unresolved.length) &&
                  surface.evidence?.(copy(r), result.kind) === true
                );
              });
        ensure(valid, "missing_current_task_evidence");
      }
      if (profile?.taskProtocol) for (const part of task.parts) if (part.kind === "text") part.interim = true;
      task.status = result.status;
      task.parts.push({ kind: "text", id: uuid(), text: result.summary });
    }

    async function execute(call: Call, expected: Revision): Promise<Receipt> {
      check();
      const tool = tools.get(call.name);
      ensure(tool, "unknown_tool");
      ensure(validate(tool.parameters, json(call.args)), "invalid_arguments");
      const permission: Permission = {
        ...identity,
        taskId: task.id,
        operationId: uuid(),
        call: copy(call),
        effect: tool.effect,
        revision: expected,
      };
      const write = tool.effect !== "read";
      const gate = async () => {
        check();
        ensure(!options.authorize || (await options.authorize(copy(permission))), "forbidden");
        check();
        ensure(current(surface) === expected, "stale_revision");
        if (Object.hasOwn(call.args, "expectedRevision"))
          ensure(call.args.expectedRevision === expected, "stale_revision");
      };
      await gate();
      if (tool.effect === "write" || tool.confirm || (write && job.confirmChanges)) {
        task.parts.push({ kind: "approval", id: permission.operationId, name: call.name, text: "pending" });
        ensure(options.approve, "approval_required");
        const allowed = await waiting(async () => options.approve!(copy(permission), signal));
        check();
        task.parts[task.parts.length - 1].text = allowed ? "approved" : "denied";
        ensure(allowed, "denied");
      }
      const dispatch = async () => {
        await gate();
        if (write) {
          task.pending = permission;
          try {
            await persist();
            ensure(!storageFailed, "storage_failed");
            await gate();
            await store.write(resourceKey(identity), key);
            await gate();
          } catch (e) {
            delete task.pending;
            if ((await store.read(resourceKey(identity))) === key) await store.remove(resourceKey(identity));
            throw e;
          }
        }
        const step: Task["parts"][number] = {
          kind: tool!.command ? "command" : "tool",
          id: call.id,
          name: tool!.command ?? call.name,
          text: "running",
          started: Date.now(),
        };
        delete task.progress;
        task.parts.push(step);
        flush();
        check();
        let value: Dict;
        try {
          const result = await tool!.execute(copy(call.args), {
            ...copy(permission),
            signal,
            progress(fraction) {
              if (!closed && !signal.aborted && Number.isFinite(fraction)) {
                task.progress = Math.max(0, Math.min(1, fraction));
                schedule();
              }
            },
          });
          const clean = json(result);
          ensure(
            isObject(clean) && typeof clean.ok === "boolean" && (!tool!.output || validate(tool!.output, clean)),
            "invalid_output"
          );
          value = clean;
        } catch (e) {
          if (write) throw new AgentError("verify_operation");
          value = { ok: false, error: errorCode(e) };
        }
        check();
        const after = current(surface);
        if (!write) ensure(expected === after, "stale_revision");
        if (write && value.ok) changed = true;
        const receipt: Receipt = { ...permission, source: "client", after, result: value };
        task.receipts.push(receipt);
        delete task.pending;
        if (profile) (task.unconfirmed ??= []).push(call.id);
        Object.assign(step, { text: value.ok ? "done" : "failed", data: value, ended: Date.now() });
        delete task.progress;
        await persist();
        ensure(!storageFailed || !write, "storage_failed");
        if (write) await store.remove(resourceKey(identity));
        check();
        flush();
        return receipt;
      };
      return write
        ? exclusive(resourceKey(identity), async () => {
            ensure((await store.read(resourceKey(identity))) === null, "verify_operation");
            return dispatch();
          })
        : dispatch();
    }

    async function local() {
      if (job.direct) {
        const r = await execute(job.direct, current(surface));
        task.status = r.result.ok ? "completed" : "failed";
        return;
      }
      const plan = job.plan!;
      let index = 0;
      let version = current(surface);
      for (let i = 0; i < (plan.maxSteps ?? plan.steps.length); i++) {
        const step = plan.steps[index];
        ensure(step, "invalid_step");
        const args = step.args(copy(job.input!), copy(task.receipts), version);
        const r = await execute({ id: uuid(), name: step.tool, args }, version);
        version = r.after;
        if (!r.result.ok && !step.next) throw new AgentError("step_failed");
        const next = step.next ? step.next(copy(r)) : index + 1;
        if (next === "finish" || next === plan.steps.length) {
          finish(plan.finish(copy(task.receipts), version));
          return;
        }
        index = next;
      }
      throw new AgentError("round_limit");
    }
    async function remote(adapter: Profile) {
      if (!cached && !job.history && adapter.historyMode === "client" && adapter.archiveKey) {
        prior = await recent(identity, threadId, adapter);
      }
      check();
      if (options.compactHistory && adapter.historyMode !== "server" && prior.length > limit) {
        const older = prior.slice(0, prior.length - limit + 1);
        const marker: Task["parts"][number] = {
          id: uuid(),
          kind: "compaction",
          text: "running",
          started: Date.now(),
          data: { count: older.length },
        };
        task.parts.push(marker);
        flush();
        try {
          const note = await options.compactHistory(
            older.map((t) => ({
              prompt: t.prompt,
              answer: t.exchanges
                .map((x) => x.text)
                .filter(Boolean)
                .join("\n"),
            })),
            signal
          );
          check();
          ensure(typeof note === "string" && note.trim() && note.length <= 32768, "invalid_summary");
          prior = [{ prompt: "[Conversation summary]\n" + note, exchanges: [] }, ...prior.slice(older.length)];
          marker.text = "done";
        } catch (e) {
          check();
          marker.text = "failed";
          prior = prior.slice(-limit);
          diagnostics(e);
        }
        marker.ended = Date.now();
        flush();
      }
      const rounds: Exchange[] = [];
      let resume: Dict[] | undefined;
      let bytes = 0;
      for (let i = 0; i < (adapter.maxRuns ?? 12); i++) {
        check();
        const runId = uuid();
        const revision = current(surface);
        task.runs++;
        const context = json(surface.readContext?.() ?? {}) as Dict;
        const output = await adapter.run({
          threadId,
          taskId: task.id,
          runId,
          signal,
          history: copy(prior),
          prompt: job.prompt,
          extras: extras && copy(extras),
          rounds: copy(rounds),
          tools: copy(defs),
          context,
          resume,
          emit(event) {
            if (closed || signal.aborted || i + 1 !== task.runs) return;
            if (event.type === "text") {
              bytes += event.delta.length;
              ensure(bytes <= 4_194_304, "response_limit");
              const id = runId + "/" + event.id;
              const last = task.parts.at(-1);
              if (last?.kind === "text" && last.id === id) last.text += event.delta;
              else task.parts.push({ kind: "text", id, text: event.delta });
            } else if (event.type === "usage") task.usage = copy(event.value);
            else {
              const part = copy(event.part);
              if (part.kind === "thinking" || part.kind === "compaction" || part.kind === "activity") {
                if (part.text === "running") part.started = Date.now();
                else part.ended = Date.now();
              }
              const existing = task.parts.find((p) => p.kind === part.kind && p.id === part.id);
              if (existing) Object.assign(existing, part);
              else task.parts.push(part);
            }
            schedule();
          },
        });
        check();
        flush();
        if (output.incomplete) {
          task.status = "incomplete";
          task.error = output.incomplete;
          return;
        }
        delete task.unconfirmed;
        resume = undefined;
        if (output.interrupts?.length) {
          ensure(!output.calls.length, "ambiguous_interrupt");
          task.awaiting = copy(output.interrupts);
          await persist();
          if (!options.interrupt) {
            task.status = "needs_input";
            return;
          }
          const requests = output.interrupts;
          resume = await waiting(async () => options.interrupt!(copy(requests), signal));
          ensure(
            resume.length === requests.length &&
              requests.every((r) => typeof r.id === "string" && resume!.some((a) => a.interruptId === r.id)),
            "invalid_resume"
          );
          delete task.awaiting;
          continue;
        }
        const calls = output.calls;
        ensure(!adapter.singleCall || calls.length <= 1, "multiple_tool_calls");
        for (const { call, value } of output.server ?? []) {
          ensure(!tools.has(call.name) && !seen.has(call.id), "invalid_server_result");
          seen.add(call.id);
          task.receipts.push({
            ...identity,
            taskId: task.id,
            operationId: uuid(),
            source: "server",
            effect: "read",
            revision,
            after: revision,
            call,
            result: value,
          });
        }
        const round: Exchange = { text: output.text, calls, results: [], native: output.native };
        rounds.push(round);
        if (!calls.length) {
          if (adapter.taskProtocol) {
            task.status = "incomplete";
            task.error = "missing_task_result";
          } else
            task.status = task.parts.some(
              (p) => p.kind === "text" || p.kind === "display" || p.kind === "tool" || p.kind === "command"
            )
              ? "completed"
              : "incomplete";
          break;
        }
        // Validate the entire batch before its first side effect.
        for (const call of calls) {
          ensure(call.id && !seen.has(call.id), "duplicate_call");
          seen.add(call.id);
          const schema =
            adapter.taskProtocol && call.name === complete ? completionSchema : tools.get(call.name)?.parameters;
          ensure(schema && validate(schema, json(call.args)), "invalid_tool_call");
        }
        let version = revision;
        for (const call of calls) {
          if (adapter.taskProtocol && call.name === complete) {
            ensure(calls.length === 1, "multiple_tool_calls");
            try {
              finish(call.args as unknown as Completion);
              round.results.push({
                id: call.id,
                name: complete,
                value: { ok: task.status === "completed", status: task.status },
              });
              rounds.push({ text: String(call.args.summary), calls: [], results: [] });
            } catch (e) {
              round.results.push({ id: call.id, name: complete, value: { ok: false, error: errorCode(e) } });
            }
            continue;
          }
          ensure(i + 1 < (adapter.maxRuns ?? 12), "round_limit");
          const receipt = await execute(call, version);
          version = receipt.after;
          const value = adapter.taskProtocol ? { ...receipt.result, evidenceCallId: call.id } : receipt.result;
          round.results.push({ id: call.id, name: call.name, value });
        }
        if (task.status !== "running") break;
      }
      if (task.status === "running") throw new AgentError("round_limit");
      if (task.status === "completed") {
        if (adapter.historyMode === "client" && adapter.archiveKey) task.transcript = copy(rounds);
        threads.delete(thread);
        threads.set(thread, {
          profile: adapter.id,
          turns:
            adapter.historyMode === "server"
              ? []
              : [...prior, { id: task.id, prompt: job.prompt, extras, exchanges: rounds }].slice(-windowSize),
        });
        while (threads.size > capacity) threads.delete(threads.keys().next().value!);
      }
    }
    async function run() {
      const abort = new Promise<never>((_, reject) => {
        const stop = () => reject(new AgentError(expired ? "timeout" : "cancelled"));
        if (signal.aborted) stop();
        else signal.addEventListener("abort", stop, { once: true });
      });
      timer = setTimeout(() => {
        expired = true;
        cancel();
      }, timeout);
      try {
        void persist();
        await Promise.race([profile ? remote(profile) : local(), abort]);
      } catch (e) {
        const code = errorCode(e);
        task.error = task.pending ? "verify_operation" : code;
        task.status = task.pending
          ? "unknown"
          : signal.aborted && !expired
            ? "cancelled"
            : ["round_limit", "timeout", "missing_terminal", "stale_revision"].includes(code)
              ? "incomplete"
              : code === "approval_required"
                ? "needs_input"
                : "failed";
      } finally {
        closed = true;
        for (const part of task.parts) {
          if (part.kind === "approval" && part.text === "pending") part.text = "cancelled";
          if (part.started !== undefined && part.text === "running") {
            part.text = task.status === "cancelled" ? "cancelled" : task.pending ? "unknown" : "failed";
            part.ended = Date.now();
          }
        }
        clearTimeout(timer);
        if (flushTimer !== undefined) clearTimeout(flushTimer);
        await persist();
        if (storageFailed) task.error = "storage_failed";
        active.delete(thread);
        notify();
        listeners.clear();
      }
      return snapshot();
    }
    const promise = Promise.resolve().then(run);
    const handle: Handle = {
      id: task.id,
      snapshot,
      cancel,
      done: () => promise,
      subscribe(listener) {
        if (!closed) listeners.add(listener);
        listener(snapshot());
        return () => {
          listeners.delete(listener);
        };
      },
    };
    active.set(thread, { target, handle });
    for (const listener of watchers.get(thread) ?? []) {
      try {
        listener(handle);
      } catch (e) {
        diagnostics(e);
      }
    }
    return handle;
  }
  return {
    bindSurface,
    history,
    /** Fork BEFORE the selected user prompt. The caller chooses a revised prompt. */
    fork(target: string, profile: Profile, threadId: string, taskId: string) {
      const surface = surfaces.get(target);
      ensure(surface && !disposed, "surface_unavailable");
      ensure(profile.historyMode !== "server", "server_fork_required");
      const prefix = partition(surface);
      const source = threads.get(prefix + encodeURIComponent(threadId));
      ensure(source && source.profile === profile.id, "missing_provider_context");
      const index = source.turns.findIndex((t) => t.id === taskId);
      ensure(index >= 0, "missing_provider_context");
      const next = uuid();
      threads.set(prefix + next, {
        profile: profile.id,
        turns: copy(source.turns.slice(0, index)),
        parent: { threadId, taskId },
      });
      while (threads.size > capacity) threads.delete(threads.keys().next().value!);
      return next;
    },
    /** A durable prefix for the UI. Revising excludes the selected exchange. */
    async branch(
      target: string,
      profile: Profile,
      threadId: string,
      taskId: string,
      mode: "continue" | "revise" = "continue"
    ) {
      const surface = surfaces.get(target);
      ensure(surface && !disposed, "surface_unavailable");
      ensure(profile.historyMode !== "server", "server_fork_required");
      const prefix = partition(surface);
      const key = prefix + encodeURIComponent(threadId);
      ensure(!active.has(key), "thread_busy");
      const source = threads.get(key);
      ensure(!source || source.profile === profile.id, "profile_mismatch");
      const next = uuid();
      const include = mode === "continue";
      const anchor = await history.anchor(surface, threadId, taskId, include);
      const task = anchor.task;
      ensure(!task.pending && !task.unconfirmed?.length && task.status !== "unknown", "verify_operation");
      ensure(!include || task.status === "completed", "invalid_branch");
      const index = source?.turns.findIndex((t) => t.id === taskId) ?? -1;
      let turns: HistoryTurn[];
      if (profile.historyMode === "client" && profile.archiveKey) {
        ensure(task.profileId === profile.archiveKey, "profile_mismatch");
        turns = await recent(surface, threadId, profile, anchor.key, include ? task : undefined);
      } else if (source && index >= 0) turns = copy(source.turns.slice(0, index + Number(include)));
      else {
        const latest = await history.page(surface, threadId, undefined, 2);
        ensure(
          !include &&
            task.status !== "completed" &&
            latest.items.at(-1)?.id === taskId &&
            (source || (latest.items.length === 1 && !latest.before)),
          "missing_provider_context"
        );
        turns = copy(source?.turns ?? []);
      }
      ensure(surfaces.has(target) && !active.has(key), "thread_busy");
      await anchor.save(next, (lastTime = Math.max(Date.now(), lastTime + 1, task.started + 1)));
      threads.set(prefix + next, { profile: profile.id, turns, parent: { threadId, taskId } });
      while (threads.size > capacity) threads.delete(threads.keys().next().value!);
      return next;
    },
    observe(target: string, threadId: string, listener: (handle: Handle) => void) {
      const surface = surfaces.get(target);
      ensure(surface, "surface_unavailable");
      const key = partition(surface) + encodeURIComponent(threadId);
      let set = watchers.get(key);
      if (!set) watchers.set(key, (set = new Set()));
      set.add(listener);
      const current = active.get(key);
      if (current) listener(current.handle);
      return () => {
        set.delete(listener);
        if (!set.size) watchers.delete(key);
      };
    },
    current(target: string, threadId: string) {
      const surface = surfaces.get(target);
      ensure(surface, "surface_unavailable");
      return active.get(partition(surface) + encodeURIComponent(threadId))?.handle;
    },
    /** Look up a business operation by its original ID. This path never invokes the tool again. */
    async reconcile(target: string, lookup: (operation: Permission) => Promise<Dict | undefined>) {
      const surface = surfaces.get(target);
      ensure(surface, "surface_unavailable");
      const pendingKey = resourceKey(surface);
      return exclusive(pendingKey, async () => {
        const key = await store.read(pendingKey);
        if (!key) return;
        ensure(key.startsWith(partition(surface) + "thread/"), "different_surface");
        const record = await store.read(key);
        ensure(record, "missing_operation");
        const task: Task = JSON.parse(record);
        ensure(key === taskKey(task), "invalid_archive");
        if (task.pending) {
          const permission = task.pending;
          ensure(!options.authorize || (await options.authorize(copy(permission))), "forbidden");
          const value = await lookup(copy(permission));
          if (value === undefined) return task;
          const result = json(value);
          ensure(isObject(result) && typeof result.ok === "boolean", "invalid_output");
          ensure(surfaces.has(target), "surface_unavailable");
          task.receipts.push({ ...permission, source: "client", result, after: current(surface) });
          const step = task.parts.find(
            (p) => (p.kind === "tool" || p.kind === "command") && p.id === permission.call.id
          );
          if (step) Object.assign(step, { text: result.ok ? "done" : "failed", data: result, ended: Date.now() });
          else
            task.parts.push({
              kind: "tool",
              name: permission.call.name,
              id: permission.call.id,
              text: result.ok ? "done" : "failed",
              data: result,
            });
          delete task.pending;
          task.status = "incomplete";
          task.error = "operation_reconciled";
          await store.write(key, JSON.stringify(task));
        }
        await store.remove(pendingKey);
        return task;
      });
    },
    start(input: Start) {
      return launch({ ...input });
    },
    invoke(target: string, tool: string, args: Dict) {
      return launch({ target, prompt: tool, direct: { id: uuid(), name: tool, args: copy(args) } });
    },
    registerPlan(plan: Plan) {
      ensure(!plans.has(plan.id) && plan.steps.length, "invalid_plan");
      ensure(
        Number.isSafeInteger(plan.maxSteps ?? plan.steps.length) && (plan.maxSteps ?? plan.steps.length) > 0,
        "invalid_budget"
      );
      plans.set(plan.id, { ...plan, steps: plan.steps.map((s) => ({ ...s })) });
    },
    runPlan(target: string, id: string, input: Dict = {}) {
      const plan = plans.get(id);
      ensure(plan, "unknown_plan");
      return launch({ target, prompt: id, plan, input: copy(input) });
    },
    forget(target: Target, threadId: string) {
      const key = partition(target) + encodeURIComponent(threadId);
      ensure(!active.has(key), "thread_busy");
      threads.delete(key);
    },
    dispose() {
      disposed = true;
      for (const task of active.values()) task.handle.cancel();
      threads.clear();
      surfaces.clear();
      plans.clear();
      watchers.clear();
    },
  };
}
export type AgentRuntime = ReturnType<typeof createAgentRuntime>;
