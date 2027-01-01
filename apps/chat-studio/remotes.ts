import { batch, signal, Storage } from "nsh";
import { AgentError } from "maomi-ui-chat/ai";
import { assistant, networkErrors, remoteFetch, type Service } from "./services";
import { gatewayAddress } from "./endpoint";
import { defaults, generation, type Generation } from "./generation";
import { documents } from "./documents";
import { preset } from "./connections";

export type Remote = Extract<Service, { kind: "gateway" }> & { id: string; needsKey: boolean };
const storageKey = "maomi.chat.remotes.v1";
const validModel = (model: unknown): model is string =>
  typeof model === "string" && model.length > 0 && model.length <= 256 && !/[\x00-\x1f\x7f]/.test(model);

export function credentials(address: string, key: string) {
  if (/[^\x21-\x7e]/.test(key.trim())) throw Error("请仅填写 API Key，不需要 Bearer 前缀。");
  return { ...gatewayAddress(address), key: key.trim() || undefined };
}

export function makeRemote(id: string, name: string, address: string, model: string, secret: string, options: Generation = defaults): Remote {
  const { endpoint, key } = credentials(address, secret);
  if (!validModel(model.trim())) throw Error("请输入模型 ID，或点击「获取模型」从列表中选择。");
  return {
    kind: "gateway", id, label: name.trim() || model.trim(), model: model.trim(),
    endpoint, key, needsKey: !!key, generation: options,
  };
}

// The stored representation is an allowlist. Never serialize a Service or hydrate a credential from disk.
function settings({ id, label, endpoint, model, needsKey, generation }: Remote) {
  return { id, label, endpoint, model, needsKey, ...generation };
}
export function createRemotes() {
  const items = signal<Remote[]>([]);
  const loading = signal(true);
  const failure = signal("");
  const saving = signal(false);
  async function load() {
    try {
      const raw = await Storage.getItem(storageKey);
      if (!raw) {
        if (preset) items.set([makeRemote("preset", preset.name, preset.address, preset.model, "", generation(preset))]);
        return;
      }
      const rows = JSON.parse(raw);
      if (!Array.isArray(rows)) throw Error();
      const ids = new Set<string>();
      items.set(rows.map(row => {
        if (typeof row.id !== "string" || !row.id || ids.has(row.id)) throw Error();
        ids.add(row.id);
        return { ...makeRemote(row.id, row.label, row.endpoint, row.model, "", generation(row)), needsKey: !!row.needsKey };
      }));
    } catch {
      failure.set("无法读取本机的连接设置。为避免覆盖原配置，请重启应用后重试。");
    } finally { loading.set(false); }
  }
  void load();

  async function replace(previous: Remote | undefined, next?: Remote) {
    if (loading() || failure() || saving() || (previous && !items().includes(previous))) throw Error();
    if (previous && next && previous.key === next.key &&
        JSON.stringify(settings(previous)) === JSON.stringify(settings(next))) return previous;
    const updated = items().filter(item => item !== previous);
    if (next) updated.unshift(next);
    saving.set(true);
    try {
      // Persist [] as well, so removing a bundled first-run preset is permanent.
      await Storage.setItem(storageKey, JSON.stringify(updated.map(settings)));
      batch(() => {
        if (previous) previous.key = undefined;
        items.set(updated);
      });
      return next;
    } finally { saving.set(false); }
  }
  return { items, loading, saving, failure, replace };
}

export async function fetchModels({ models, key }: ReturnType<typeof credentials>, signal: AbortSignal) {
  const headers: Record<string, string> = { Accept: "application/json" };
  if (key) headers.Authorization = "Bearer " + key;
  const response = await remoteFetch(models, { headers, signal });
  if (!response.ok) {
    await response.body?.cancel().catch(() => {});
    throw new AgentError("http_" + response.status);
  }
  const body = await response.json().catch(() => null) as { data?: { id?: string }[] } | null;
  if (!Array.isArray(body?.data)) throw new AgentError("invalid_models");
  const names = body.data.map(m => m?.id).filter(validModel).map(id => id.trim()).filter(Boolean);
  if (!names.length) throw new AgentError("invalid_models");
  return [...new Set(names)];
}

// Exercise exactly the streaming adapter used for chat, with no history, tools, files or dashboard state.
export async function probe(service: Remote, signal: AbortSignal) {
  const start = performance.now();
  let first: number | undefined;
  const result = await assistant(service, () => false, documents()).run({
    taskId: "test", threadId: "test", runId: "test", signal, history: [], rounds: [], tools: [],
    prompt: "请只回复 OK。", context: {},
    emit(event) {
      if (event.type === "text" && event.delta && first === undefined) first = performance.now() - start;
    },
  });
  if (!result.text.trim() || result.incomplete || first === undefined) throw new AgentError("empty_stream");
  return Math.round(first);
}

export function connectionError(error: unknown, listing: boolean) {
  const code = error instanceof AgentError ? error.message : "";
  if (code === "local_network" || code === "remote_network") return networkErrors[code];
  if (code === "http_401" || code === "http_403") return "认证失败，请检查 API Key 和模型访问权限。";
  if (code === "http_429") return "服务繁忙或超过调用额度，请稍后重试。";
  if (listing && (code === "http_404" || code === "http_405" || code === "invalid_models"))
    return "没有获取到模型列表，可手动填写模型 ID 继续测试。";
  if (code === "http_404") return "找不到对话接口或模型，请检查服务地址和模型 ID。";
  if (code.startsWith("http_")) return "服务返回 HTTP " + code.slice(5) + "，请检查地址、模型和服务状态。";
  if (code) return "没有收到完整的流式回答，请确认服务支持 Chat Completions 和 SSE。";
  return networkErrors.remote_network;
}
