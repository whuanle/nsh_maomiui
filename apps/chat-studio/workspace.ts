import { batch, cleanup, computed, signal } from "nsh";
import { createAgentRuntime, type Task } from "maomi-ui-chat/ai";
import { measureProfile, type ModelTiming } from "maomi-ui-chat/protocols";
import { bindChatView, createApprovalQueue } from "maomi-ui-chat/runtime";
import { createDashboard, identity } from "./dashboard";
import { assistant, commands, offline, type Service } from "./services";
import { defaults } from "./generation";
import { documents } from "./documents";
import { createRemotes, type Remote } from "./remotes";

export function createWorkspace() {
  const remotes = createRemotes();
  const approvals = createApprovalQueue();
  const board = createDashboard();
  const engine = createAgentRuntime({
    approve: approvals.approve, historyLimit: 4, cacheThreads: 120,
    compactHistory: turns => turns.map(t => t.prompt.slice(-100) + " → " + t.answer.slice(0, 120)).join("\n"),
  });
  const page = engine.bindSurface(board.surface);
  // A model picked from /models shares its connection's credentials, never its chat history.
  const origins = new WeakMap<Service, Service>();
  const source = (service: Service) => origins.get(service) ?? service;
  let sequence = 0;
  function newRoom(service: Service) {
    const id = String(++sequence);
    const agent = signal(service.kind === "offline");
    const preferences = signal(service.kind === "gateway" ? service.generation : defaults);
    const docs = documents(service.kind === "gateway" ? preferences : undefined);
    const timings = new Map<string, ModelTiming[]>();
    const profile = assistant(service, agent, docs, preferences);
    const archived = signal(false);
    const view = bindChatView(engine, {
      ...identity, target: page.id, threadId: id,
      profile: {
        ...profile,
        run(req) {
          const records = timings.get(req.taskId) ?? [];
          timings.set(req.taskId, records);
          return measureProfile(profile, record => records.push(record), () => performance.now()).run(req);
        },
      },
      composer: {
        items: commands, files: docs.files,
        onSelect() {
          if (!view.busy()) agent.set(true);
        },
      },
    });
    const last = () => view.rows().at(-1)?.task();
    const title = computed(() => {
      const first = view.rows()[0]?.task();
      return (first?.prompt.trim() || first?.extras?.files[0]?.name || "新对话").replace(/\s+/g, " ").slice(0, 32);
    });
    const pending = () => approvals.pending().find(p => p.taskId === last()?.id);
    const status = computed(() => pending() ? "等待确认" : view.busy() ? "正在生成" :
      last()?.status === "completed" ? "回答就绪" : last()?.status === "cancelled" ? "已停止" :
      last() ? "查看结果" : view.draft() ? "草稿已保留" : "可以提问");
    function metrics(task: Task) {
      const samples = timings.get(task.id);
      const end = samples?.at(-1);
      if (!end || end.firstTextMs === undefined) return "";
      const steps = task.parts.filter(p => p.kind === "tool");
      const ms = steps.reduce((sum, s) => sum + ((s.ended ?? 0) - (s.started ?? 0)), 0);
      return (samples && samples.length > 1 ? "选工具 " + Math.round(samples[0].elapsedMs) + " ms   ·   " : "") +
        (steps.length ? "执行 " + (ms || "<1") + " ms   ·   " : "") +
        "回答首字 " + Math.round(end.firstTextMs) + " ms   ·   " + end.chunks + " 段";
    }
    return { id, service, view, agent, last, title, pending, status, metrics, archived, preferences, preview: docs.preview };
  }
  const rooms = signal([newRoom(offline)]);
  const current = signal(rooms()[0]);
  function create(service = current().archived() ? offline : current().service) {
    const room = newRoom(service);
    batch(() => {
      rooms.update(all => [room, ...all]);
      current.set(room);
    });
    return room;
  }
  function select(id: string) {
    const room = rooms().find(r => r.id === id);
    if (room) current.set(room);
  }
  function change(service: Service) {
    const room = rooms().find(r => r.service === service);
    if (room) current.set(room);
    else create(service);
  }
  function switchModel(id: string) {
    const service = source(current().service);
    if (service.kind !== "gateway" || current().archived()) return;
    if (id === service.model) return change(service);
    const match = rooms().find(r => source(r.service) === service && r.service.kind === "gateway" && r.service.model === id);
    if (match) return change(match.service);
    const variant: Service = {
      kind: "gateway", label: id, endpoint: service.endpoint, model: id,
      get key() { return service.key; }, generation: service.generation,
    };
    origins.set(variant, service);
    create(variant);
  }
  async function saveRemote(previous: Remote | undefined, next?: Remote) {
    const saved = await remotes.replace(previous, next);
    // A configuration change must never forward an existing room's messages or attachments to a new service.
    if (previous && previous !== saved) {
      for (const room of rooms()) {
        if (source(room.service) === previous) {
          room.view.stop();
          room.archived.set(true);
        }
      }
    }
    if (saved) change(saved);
    else if (current().archived()) change(offline);
  }
  cleanup(() => {
    for (const room of rooms()) {
      room.view.stop();
      room.view.dispose();
    }
    page.dispose();
    engine.dispose();
  });
  return { board, current, rooms, create, select, change, source, switchModel, remotes, saveRemote, decide: approvals.decide };
}
export type Workspace = ReturnType<typeof createWorkspace>;
export type Room = ReturnType<Workspace["current"]>;
