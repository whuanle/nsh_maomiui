import {
  AgentError,
  copy,
  ensure,
  isObject,
  type Call,
  type Dict,
  type Json,
  type Profile,
  type Request,
  type Round,
} from "./core.ts";
import { frames, type Connection } from "./transport.ts";
import { list, parsed, patch, str, streamText, toolCall, turns } from "./wire.ts";

export interface AgentOptions extends Connection {
  model?: string;
  archiveKey?: string;
  maxRuns?: number;
  taskProtocol?: boolean;
  state?: (thread: string) => Json;
  onEvent?: (event: Dict, request: Pick<Request, "threadId" | "runId">) => void;
}
export interface MoaiOptions extends AgentOptions {
  uiTools?: boolean;
  teamAgentId?: string;
  serverApproval?: (input: { threadId: string; call: Call; signal: AbortSignal }) => Promise<void>;
}
export interface BiOptions extends AgentOptions {
  surface: string;
  teamId?: number;
  fast?: boolean;
}
const taskSurfaces = [
  "ops-dashboard-design",
  "ops-search",
  "ops-charts",
  "ops-analytics",
  "ops-service-map",
  "ops-log-consumption",
];
const displayNames = ["ui_show_chart", "ui_show_code", "ui_show_document"];
const reserved = (name: string) => name === "call_tool" || name.startsWith("ui_") || name.startsWith("subagent_");

function messages(req: Request, delta: boolean): Dict[] {
  const all: Dict[] = [];
  let seq = 0;
  const id = () => req.threadId + "-" + seq++;
  for (const turn of turns(req)) {
    all.push({ role: "user", id: turn.id ?? id(), content: turn.prompt });
    for (const exchange of turn.exchanges) {
      if (exchange.native) all.push(...exchange.native);
      else all.push({ role: "assistant", id: id(), content: exchange.text });
      for (const r of exchange.results)
        all.push({
          id: (turn.id ?? req.taskId) + "-" + r.id,
          role: "tool",
          toolCallId: r.id,
          content: JSON.stringify(r.value),
        });
    }
  }
  if (!delta) return all;
  if (!req.rounds.length) return [{ role: "user", id: req.taskId, content: req.prompt }];
  return all.slice(-req.rounds.at(-1)!.results.length);
}
function asciiContext(context: Dict) {
  const raw = JSON.stringify(context).replace(
    /[^\x20-\x7e]/g,
    (c) => "\\u" + c.charCodeAt(0).toString(16).padStart(4, "0")
  );
  ensure(raw.length <= 8192, "page_context_limit");
  return raw;
}
function create(mode: "ag-ui" | "moai" | "moai-bi", opts: AgentOptions): Profile {
  const bi = mode === "moai-bi" ? (opts as BiOptions) : undefined;
  const moai = mode === "moai" ? (opts as MoaiOptions) : undefined;
  const strict = opts.taskProtocol ?? (!!bi && taskSurfaces.includes(bi.surface));
  const states = new Map<string, Json>();
  return {
    id: [mode, opts.endpoint, opts.model, bi?.surface, bi?.teamId, moai?.teamAgentId].join("|"),
    surface: bi?.surface,
    historyMode: moai ? "server" : "client",
    archiveKey: opts.archiveKey ?? (bi ? [mode, bi.surface, bi.teamId, opts.model].join("|") : undefined),
    taskProtocol: strict,
    singleCall: strict,
    clientPrefix: bi ? "fe_" : undefined,
    reserved: moai ? reserved : undefined,
    maxRuns: opts.maxRuns ?? (moai ? 6 : bi?.surface === "ops-dashboard-design" ? 64 : 12),
    async run(req) {
      const headers: Record<string, string> = {};
      if (bi) {
        headers["X-Bi-Ai-Page-Context"] = asciiContext(req.context);
        if (bi.teamId !== undefined) {
          ensure(Number.isSafeInteger(bi.teamId) && bi.teamId > 0, "invalid_team");
          headers["X-Bi-Ai-Team-Id"] = String(bi.teamId);
        }
        if (bi.fast) headers["X-Bi-Ai-Fast-Mode"] = "1";
        if (opts.model) headers["X-Bi-Ai-Model-Id"] = opts.model;
      }
      if (moai) {
        if (moai.uiTools) headers["X-Moai-Ui-Tools"] = "1";
        if (moai.serverApproval) headers["X-Moai-Tool-Approval"] = "approval";
        if (opts.model) headers["X-Moai-Model-Id"] = opts.model;
        if (moai.teamAgentId) headers["X-Moai-Team-Agent-Id"] = moai.teamAgentId;
      }
      let state: Json = states.get(req.threadId) ?? opts.state?.(req.threadId) ?? {};
      const body: Dict = {
        threadId: req.threadId,
        runId: req.runId,
        messages: messages(req, !!moai),
        tools: copy(req.tools) as unknown as Json,
        state,
        context: [],
        forwardedProps: {},
      };
      const inputs = (moai ? [] : req.history)
        .filter((t) => t.extras)
        .map((t) => ({ messageId: t.id, ...t.extras }));
      if (req.extras) inputs.push({ messageId: req.taskId, ...req.extras });
      if (inputs.length) body.forwardedProps = { maomiInputs: copy(inputs) as unknown as Json };
      if (req.resume) body.resume = req.resume;
      const calls = new Map<string, { name: string; raw: string; call?: Call; result?: Dict }>();
      const activities = new Map<string, Json>();
      const text = streamText(req);
      let interrupts: Dict[] | undefined,
        finished = false;
      const part = (id: string, name: string, data: Json, kind: "display" | "activity" | "tool" = "activity") =>
        req.emit({ type: "part", part: { id, name, kind, data, text: name } });
      let chunkId = "";
      let messageId = "";
      for await (const f of frames(opts, body, req.signal, headers)) {
        const type = str(f.type);
        ensure(!finished, "after_terminal");
        if (type === "RUN_ERROR") throw new AgentError("run_error");
        if (type !== "TOOL_CALL_CHUNK" && chunkId) {
          const pending = calls.get(chunkId)!;
          pending.call = toolCall(req, chunkId, pending.name, pending.raw);
          chunkId = "";
        }
        if (type === "RUN_STARTED" || type === "RUN_FINISHED") {
          ensure(
            (!f.threadId || f.threadId === req.threadId) && (!f.runId || f.runId === req.runId),
            "run_mismatch"
          );
          if (type === "RUN_FINISHED") {
            finished = true;
            if (isObject(f.outcome) && f.outcome.type === "interrupt") {
              interrupts = list(f.outcome.interrupts);
              ensure(interrupts.length, "empty_interrupt");
            }
          }
        } else if (type === "REASONING_START" || type === "THINKING_START" || type === "REASONING_MESSAGE_START")
          text.thinking(true);
        else if (type === "REASONING_END" || type === "THINKING_END" || type === "REASONING_MESSAGE_END")
          text.thinking(false);
        else if (type === "STEP_STARTED" || type === "STEP_FINISHED") {
          const name = str(f.stepName).slice(0, 128);
          req.emit({
            type: "part",
            part: {
              kind: "activity",
              id: req.runId + "/step/" + name,
              name,
              text: type === "STEP_STARTED" ? "running" : "done",
            },
          });
        } else if (type === "CUSTOM" && f.name === "maomi.compaction" && isObject(f.value)) {
          const status = str(f.value.status);
          ensure(["running", "done", "failed"].includes(status), "invalid_compaction");
          req.emit({ type: "part", part: { kind: "compaction", id: req.runId + "/compaction", text: status } });
        } else if (type === "TEXT_MESSAGE_START") messageId = str(f.messageId);
        else if (type === "TEXT_MESSAGE_CONTENT" || type === "TEXT_MESSAGE_CHUNK") {
          if (f.messageId) messageId = str(f.messageId);
          ensure(messageId, "missing_message_id");
          text.append(f.delta, messageId);
        } else if (type === "TOOL_CALL_CHUNK") {
          if (f.toolCallId && f.toolCallId !== chunkId) {
            if (chunkId) {
              const prev = calls.get(chunkId)!;
              prev.call = toolCall(req, chunkId, prev.name, prev.raw);
            }
            chunkId = str(f.toolCallId);
            ensure(!calls.has(chunkId), "duplicate_call");
            calls.set(chunkId, { name: str(f.toolCallName), raw: "" });
          }
          const current = calls.get(chunkId);
          ensure(current && (!f.toolCallName || current.name === f.toolCallName), "invalid_tool_sequence");
          if (f.delta) current.raw += str(f.delta);
          ensure(current.raw.length <= 262144, "arguments_limit");
        } else if (type === "TOOL_CALL_START") {
          const id = str(f.toolCallId);
          ensure(id && !calls.has(id), "duplicate_call");
          calls.set(id, { name: str(f.toolCallName), raw: "" });
        } else if (type === "TOOL_CALL_ARGS" || type === "TOOL_CALL_END" || type === "TOOL_CALL_RESULT") {
          const id = str(f.toolCallId),
            p = calls.get(id);
          ensure(p && !p.result && (!f.toolCallName || f.toolCallName === p.name), "invalid_tool_sequence");
          if (type === "TOOL_CALL_RESULT") {
            ensure(p.call && !req.tools.some((t) => t.name === p.name), "invalid_tool_result");
            let value: Json = f.content;
            if (typeof value === "string") {
              try {
                value = parsed(value);
              } catch {
                /* opaque tool output */
              }
            }
            p.result = isObject(value) ? value : { value };
            if (!displayNames.includes(p.name)) part(id, p.name, p.result, "tool");
          } else {
            ensure(!p.call, "invalid_tool_sequence");
            if (type === "TOOL_CALL_ARGS") {
              p.raw += str(f.delta);
              ensure(p.raw.length <= 262144, "arguments_limit");
            } else {
              p.call = toolCall(req, id, p.name, p.raw);
              if (moai && displayNames.includes(p.name)) part(id, p.name, p.call.args, "display");
              if (moai?.serverApproval && p.name === "call_tool") {
                await moai.serverApproval({ threadId: req.threadId, call: copy(p.call), signal: req.signal });
              }
            }
          }
        } else if (type === "STATE_SNAPSHOT") state = f.snapshot;
        else if (type === "STATE_DELTA") state = patch(state, list(f.delta));
        else if (type === "ACTIVITY_SNAPSHOT" || type === "ACTIVITY_DELTA") {
          const id = str(f.messageId);
          if (type === "ACTIVITY_DELTA") ensure(activities.has(id), "missing_activity");
          const data =
            type === "ACTIVITY_SNAPSHOT" ? f.content : patch(activities.get(id)!, list(f.patch ?? f.delta));
          activities.set(id, data);
          part(id, str(f.activityType), data);
        } else if (type === "CUSTOM" && ["moai.workflow", "moai.subagent"].includes(String(f.name))) {
          part(crypto.randomUUID(), str(f.name), f.value);
        }
        opts.onEvent?.(copy(f), { threadId: req.threadId, runId: req.runId });
      }
      ensure(finished, "missing_terminal");
      text.thinking(false);
      const result: Round = { text: text.text(), calls: [], server: [], interrupts };
      const native: Dict[] = [];
      const items: Dict[] = [];
      for (const p of calls.values()) {
        ensure(p.call, "invalid_tool_sequence");
        const call = p.call;
        if (req.tools.some((t) => t.name === call.name)) result.calls.push(call);
        else if (p.result) result.server!.push({ call, value: p.result });
        else if (!moai) throw new AgentError("unresolved_tool");
        else continue;
        items.push({
          id: call.id,
          type: "function",
          function: { name: call.name, arguments: JSON.stringify(call.args) },
        });
      }
      if (text.text() || items.length)
        native.push({
          id: crypto.randomUUID(),
          role: "assistant",
          content: text.text(),
          ...(items.length ? { toolCalls: items } : {}),
        });
      for (const { call, value } of result.server!)
        native.push({ id: crypto.randomUUID(), role: "tool", toolCallId: call.id, content: JSON.stringify(value) });
      result.native = native;
      if (!bi && !moai) states.set(req.threadId, state);
      return result;
    },
  };
}
export const agUi = (options: AgentOptions) => create("ag-ui", options);
export const moai = (options: MoaiOptions) => create("moai", options);
export const moaiBi = (options: BiOptions) => create("moai-bi", options);
