import type { Dict } from "maomi-ui-chat/ai";
import type { Transport } from "maomi-ui-chat/protocols";

// Local test agent. Only the network endpoint is replaced. The runner performs the real page edits.
export const simulate: Transport = async (body, _, signal) => {
  const messages = body.messages as Dict[];
  const last = messages.at(-1)!;
  const prompt = String(messages.filter((m) => m.role === "user").at(-1)!.content);
  const inputs = (body.forwardedProps as Dict).maomiInputs as Dict[] | undefined;
  const extra = inputs?.find((input) => input.messageId === messages.filter((m) => m.role === "user").at(-1)?.id);
  const refs = (extra?.references ?? []) as Dict[];
  const has = (kind: string, id: string) => refs.some((x) => x.kind === kind && x.id === id);
  const asksWrite = /添加|增加|新增|创建/.test(prompt) || has("command", "trend");
  const period = /七天|7\s*天|一周/.test(prompt) ? "7d" : "12h";
  const undo = /撤销|移除/.test(prompt);
  const latest = last.role === "tool" ? (JSON.parse(String(last.content)) as Dict) : undefined;
  const call = (name: string, args: Dict): Dict[] => {
    const toolCallId = crypto.randomUUID();
    return [
      { type: "TOOL_CALL_START", toolCallName: name, toolCallId },
      { type: "TOOL_CALL_ARGS", delta: JSON.stringify(args), toolCallId },
      { type: "TOOL_CALL_END", toolCallId },
    ];
  };
  function response(): Dict[] {
    if (!latest) {
      if (undo) return call("fe_undo_design", {});
      if (asksWrite) return call("fe_apply_design", { window: period });
      return call("fe_validate_design", { window: period });
    }
    if (!latest.ok)
      return call("fe_complete_task", {
        status: "failed",
        kind: "analysis",
        summary: "本次修改未生效。",
        evidenceCallIds: [],
      });
    if (!latest.checked) return call("fe_validate_design", { window: latest.window ?? period });
    let summary = String(latest.summary);
    if (has("skill", "diagnose"))
      summary += "\n\n**异常诊断** · 14 时有 34 次失败，建议先对照该时段的发布和慢请求记录。";
    if (has("mention", "errors")) summary += "\n\n引用指标 · 最近 12 小时错误率";
    if (Array.isArray(extra?.files) && extra.files.length)
      summary += "\n\n已收到 " + extra.files.length + " 个附件，本地示例仅校验仪表盘数据。";
    return call("fe_complete_task", {
      status: "completed",
      kind: "analysis",
      summary,
      evidenceCallIds: [String(latest.evidenceCallId)],
    });
  }
  const events: Dict[] = [{ type: "RUN_STARTED", threadId: body.threadId, runId: body.runId }];
  if (!latest) {
    events.push({ type: "REASONING_START" }, { type: "REASONING_END" });
    const messageId = crypto.randomUUID();
    events.push({ type: "TEXT_MESSAGE_START", messageId, role: "assistant" });
    const intro = undo
      ? "将恢复上个版本，并重新验证数据。"
      : asksWrite
        ? "我会在当前草稿中添加错误率趋势，随后校验数据。"
        : period === "7d" ? "我会核对最近七天的错误率。" : "我会读取最近 12 小时的请求样本，核对各时段的错误率。";
    for (let i = 0; i < intro.length; i += 4)
      events.push({ type: "TEXT_MESSAGE_CONTENT", messageId, delta: intro.slice(i, i + 4) });
    events.push({ type: "TEXT_MESSAGE_END", messageId });
  }
  events.push(...response(), { type: "RUN_FINISHED", threadId: body.threadId, runId: body.runId });
  const encoder = new TextEncoder();
  let index = 0;
  return new Response(
    new ReadableStream<Uint8Array>({
      async pull(controller) {
        if (signal.aborted || index === events.length) {
          controller.close();
          return;
        }
        await new Promise<void>((resolve) =>
          setTimeout(resolve, events[index].type === "REASONING_END" ? 680 : 45)
        );
        controller.enqueue(encoder.encode("data: " + JSON.stringify(events[index++]) + "\n\n"));
      },
    }),
    { headers: { "Content-Type": "text/event-stream" } }
  );
};
