import {
  ensure,
  isObject,
  type Call,
  type Dict,
  type FileReference,
  type Maybe,
  type Json,
  type Profile,
  type Request,
  type Round,
} from "./core.ts";
import { frames, type Connection } from "./transport.ts";
import { dict, list, str, streamText, toolCall, turns } from "./wire.ts";

export interface ModelOptions extends Connection {
  model: string;
  system?: string;
  maxRuns?: number;
  filePart?: (file: FileReference, signal: AbortSignal) => Maybe<Dict>;
}
type Format = "responses" | "chat" | "claude" | "gemini";
const resultText = (v: Dict) => JSON.stringify(v);
async function input(req: Request, format: Format, options: ModelOptions) {
  const { system } = options;
  const all: Dict[] = [];
  if (format === "chat" && system) all.push({ role: "system", content: system });
  for (const turn of turns(req)) {
    const files = turn.extras?.files ?? [];
    const parts: Dict[] = [];
    if (files.length) {
      ensure(options.filePart, "file_resolver_required");
      for (const file of files) {
        req.signal.throwIfAborted();
        const part = await options.filePart(file, req.signal);
        ensure(isObject(part), "invalid_file_part");
        parts.push(part);
      }
    }
    if (format === "gemini")
      all.push({ role: "user", parts: [...(turn.prompt ? [{ text: turn.prompt }] : []), ...parts] });
    else if (parts.length)
      all.push({
        role: "user",
        content: [
          ...(turn.prompt ? [{ type: format === "responses" ? "input_text" : "text", text: turn.prompt }] : []),
          ...parts,
        ],
      });
    else all.push({ role: "user", content: turn.prompt });
    for (const x of turn.exchanges) {
      ensure(x.native, "missing_provider_context");
      all.push(...x.native);
      if (!x.results.length) continue;
      if (format === "claude")
        all.push({
          role: "user",
          content: x.results.map((r) => ({
            type: "tool_result",
            tool_use_id: r.id,
            content: resultText(r.value),
            is_error: r.value.ok === false,
          })),
        });
      if (format === "chat")
        for (const r of x.results) all.push({ role: "tool", tool_call_id: r.id, content: resultText(r.value) });
      if (format === "responses")
        for (const r of x.results)
          all.push({ type: "function_call_output", call_id: r.id, output: resultText(r.value) });
      if (format === "gemini") {
        const parts = list(x.native[0].parts);
        all.push({
          role: "user",
          parts: x.results.map((r) => ({
            functionResponse: {
              name: r.name,
              response: r.value,
              ...(parts.some((p) => isObject(p.functionCall) && p.functionCall.id === r.id) ? { id: r.id } : {}),
            },
          })),
        });
      }
    }
  }
  return all;
}

async function body(req: Request, format: Format, options: ModelOptions): Promise<Dict> {
  const { model, system } = options;
  const history = await input(req, format, options);
  const declarations = req.tools.map((t) => ({
    name: t.name,
    description: t.description,
    parameters: t.parameters as unknown as Dict,
  }));
  const tools = declarations.length > 0;
  switch (format) {
    case "chat":
      return {
        model,
        stream: true,
        messages: history,
        stream_options: { include_usage: true },
        ...(tools ? { tools: declarations.map((t) => ({ type: "function", function: t })) } : {}),
      };
    case "responses":
      return {
        model,
        stream: true,
        input: history,
        store: false,
        include: ["reasoning.encrypted_content"],
        ...(system ? { instructions: system } : {}),
        ...(tools ? { tools: declarations.map((t) => ({ type: "function", ...t, strict: false })) } : {}),
      };
    case "claude":
      return {
        model,
        stream: true,
        messages: history,
        max_tokens: 4096,
        ...(system ? { system } : {}),
        ...(tools
          ? {
              tools: declarations.map(({ name, description, parameters }) => ({
                name,
                description,
                input_schema: parameters,
              })),
            }
          : {}),
      };
    case "gemini":
      return {
        contents: history,
        ...(system ? { systemInstruction: { parts: [{ text: system }] } } : {}),
        ...(tools
          ? {
              tools: [
                {
                  functionDeclarations: declarations.map(({ name, description, parameters }) => ({
                    name,
                    description,
                    parametersJsonSchema: parameters,
                  })),
                },
              ],
            }
          : {}),
      };
  }
}
function modelProfile(format: Format, options: ModelOptions): Profile {
  const endpoint =
    options.endpoint ??
    {
      responses: "https://api.openai.com/v1/responses",
      chat: "https://api.openai.com/v1/chat/completions",
      claude: "https://api.anthropic.com/v1/messages",
      gemini:
        "https://generativelanguage.googleapis.com/v1beta/models/" +
        encodeURIComponent(options.model) +
        ":streamGenerateContent?alt=sse",
    }[format];
  return {
    id: [format, endpoint, options.model].join("|"),
    maxRuns: options.maxRuns,
    async run(req): Promise<Round> {
      const text = streamText(req);
      const stream = frames(
        { ...options, endpoint },
        await body(req, format, options),
        req.signal,
        format === "claude" ? { "anthropic-version": "2023-06-01" } : {}
      );
      const calls: Call[] = [],
        native: Dict[] = [];
      let terminal = false,
        reason = "";
      const usage = (v: Json | undefined) => {
        if (isObject(v)) req.emit({ type: "usage", value: v });
      };
      const source = (v: Json) =>
        req.emit({ type: "part", part: { id: crypto.randomUUID(), kind: "source", text: "source", data: v } });
      if (format === "responses") {
        const items = new Map<number, Dict>();
        for await (const event of stream) {
          if (
            (event.type === "response.output_item.added" || event.type === "response.output_item.done") &&
            isObject(event.item) &&
            event.item.type === "reasoning"
          )
            text.thinking(event.type === "response.output_item.added");
          if (event.type === "response.output_text.delta" || event.type === "response.refusal.delta")
            text.append(event.delta, String(event.item_id) + "/" + String(event.content_index));
          if (event.type === "response.output_text.annotation.added") source(event.annotation);
          if (event.type === "response.output_item.done") items.set(Number(event.output_index), dict(event.item));
          if (event.type === "response.failed" || event.type === "response.incomplete")
            return { text: text.text(), calls: [], incomplete: String(event.type) };
          if (event.type === "response.completed") {
            const response = dict(event.response);
            usage(response.usage);
            native.push(
              ...(Array.isArray(response.output)
                ? list(response.output)
                : [...items].sort((a, b) => a[0] - b[0]).map((v) => v[1]))
            );
            terminal = true;
          }
        }
        for (const item of native)
          if (item.type === "function_call") {
            calls.push(toolCall(req, str(item.call_id), str(item.name), str(item.arguments)));
          }
      } else if (format === "chat") {
        const pending = new Map<number, { id: string; name: string; args: string }>();
        for await (const f of stream) {
          if (f.type === "[DONE]") break;
          usage(f.usage);
          const choice = list(f.choices).find((c) => !c.index);
          if (!choice) continue;
          const delta = dict(choice.delta ?? {});
          if (delta.reasoning_content || delta.reasoning) text.thinking(true);
          text.append(delta.content ?? delta.refusal);
          for (const tool of list(delta.tool_calls)) {
            const index = Number(tool.index),
              fn = dict(tool.function ?? {});
            const p = pending.get(index) ?? { id: "", name: "", args: "" };
            if (tool.id) {
              ensure(!p.id || p.id === tool.id, "invalid_tool_sequence");
              p.id = str(tool.id);
            }
            if (fn.name) p.name += str(fn.name);
            if (fn.arguments) p.args += str(fn.arguments);
            ensure(p.args.length <= 262144 && Number.isSafeInteger(index), "invalid_tool_call");
            pending.set(index, p);
          }
          if (choice.finish_reason) reason = str(choice.finish_reason);
        }
        terminal = !!reason;
        if (terminal && !["stop", "tool_calls"].includes(reason))
          return { text: text.text(), calls: [], incomplete: reason };
        ensure(!pending.size || reason === "tool_calls", "invalid_tool_sequence");
        for (const [, p] of [...pending].sort((a, b) => a[0] - b[0]))
          calls.push(toolCall(req, p.id, p.name, p.args));
        native.push({
          role: "assistant",
          content: text.text(),
          ...(calls.length
            ? {
                tool_calls: calls.map((c) => ({
                  id: c.id,
                  type: "function",
                  function: { name: c.name, arguments: JSON.stringify(c.args) },
                })),
              }
            : {}),
        });
      } else if (format === "claude") {
        const blocks = new Map<number, Dict>(),
          args = new Map<number, string>();
        const open = new Set<number>();
        for await (const f of stream) {
          const i = Number(f.index);
          if (f.type === "content_block_start") {
            ensure(!blocks.has(i), "invalid_block");
            const b = dict(f.content_block);
            if (b.type === "thinking" || b.type === "redacted_thinking") text.thinking(true);
            blocks.set(i, b);
            open.add(i);
            if (b.type === "text") text.append(b.text, String(i));
          } else if (f.type === "content_block_delta") {
            const b = blocks.get(i),
              d = dict(f.delta);
            ensure(b && open.has(i), "invalid_block");
            if (d.type === "text_delta") {
              text.append(d.text, String(i));
              b.text = String(b.text ?? "") + str(d.text);
            }
            if (d.type === "input_json_delta") {
              const s = (args.get(i) ?? "") + str(d.partial_json);
              ensure(s.length <= 262144, "arguments_limit");
              args.set(i, s);
            }
            if (d.type === "citations_delta") source(d.citation);
            if (d.type === "thinking_delta") b.thinking = String(b.thinking ?? "") + str(d.thinking);
            if (d.type === "signature_delta") b.signature = String(b.signature ?? "") + str(d.signature);
          } else if (f.type === "content_block_stop") {
            ensure(open.delete(i), "invalid_block");
            text.thinking(false);
          } else if (f.type === "message_delta") {
            reason = str(dict(f.delta).stop_reason);
            usage(f.usage);
          } else if (f.type === "message_stop") terminal = true;
        }
        if (terminal && !["end_turn", "stop_sequence", "tool_use"].includes(reason))
          return { text: text.text(), calls: [], incomplete: reason || "unknown_stop" };
        ensure(!open.size, "incomplete_block");
        const content: Dict[] = [];
        for (const [i, b] of [...blocks].sort((a, b) => a[0] - b[0])) {
          if (b.type === "tool_use") {
            ensure(reason === "tool_use", "invalid_tool_sequence");
            const c = toolCall(req, str(b.id), str(b.name), args.get(i) ?? dict(b.input));
            b.input = c.args;
            calls.push(c);
          }
          content.push(b);
        }
        native.push({ role: "assistant", content });
      } else {
        const parts: Dict[] = [];
        for await (const f of stream) {
          usage(f.usageMetadata);
          if (isObject(f.promptFeedback) && f.promptFeedback.blockReason)
            return { text: text.text(), calls: [], incomplete: "blocked" };
          const choice = list(f.candidates).find((c) => !c.index);
          if (!choice) continue;
          if (choice.groundingMetadata) source(choice.groundingMetadata);
          for (const p of list(dict(choice.content ?? {}).parts)) {
            parts.push(p);
            if (p.thought) text.thinking(true);
            if (!p.thought) text.append(p.text);
            if (p.functionCall) {
              const fn = dict(p.functionCall);
              calls.push(
                toolCall(
                  req,
                  typeof fn.id === "string" ? fn.id : crypto.randomUUID(),
                  str(fn.name),
                  dict(fn.args ?? {})
                )
              );
            }
          }
          if (choice.finishReason) reason = str(choice.finishReason);
        }
        terminal = !!reason;
        if (terminal && reason !== "STOP") return { text: text.text(), calls: [], incomplete: reason };
        native.push({ role: "model", parts });
      }
      ensure(terminal, "missing_terminal");
      text.thinking(false);
      return { text: text.text(), calls, native };
    },
  };
}
export const openaiResponses = (options: ModelOptions) => modelProfile("responses", options);
export const openaiChat = (options: ModelOptions) => modelProfile("chat", options);
export const claude = (options: ModelOptions) => modelProfile("claude", options);
export const gemini = (options: ModelOptions) => modelProfile("gemini", options);
