import { platform } from "nsh";
import { AgentError, type Dict, type Profile, type Request } from "maomi-ui-chat/ai";
import { openaiChat } from "maomi-ui-chat/protocols";
import { defaults, type Generation } from "./generation";
import { documents, isPicture } from "./documents";
import { peak, samples, type Range } from "./dashboard";
import { requestFoundation } from "../../examples/ai-assistant/foundation";
import { localHost } from "./endpoint";

export const networkErrors = {
  remote_network: "连接失败，请检查地址、端口、网络与证书，确认服务可从本机访问。",
  local_network: "无法连接内网服务。请确认服务已对局域网开放，并在「系统设置 → 隐私与安全性 → 本地网络」允许 Maomi Chat 后重试。",
};

export async function remoteFetch(url: string, options: RequestInit) {
  try { return await fetch(url, { ...options, redirect: "error" }); }
  catch (error) {
    if (options.signal?.aborted) throw error;
    const local = platform.os === "macos" && localHost(new URL(url).hostname);
    throw new AgentError(local ? "local_network" : "remote_network");
  }
}

export type Preset = { name: string; address: string; model: string } & Generation;
export type Service =
  | { kind: "offline"; label: string }
  | { kind: "apple"; label: string; path: string }
  | { kind: "gateway"; label: string; endpoint: string; model: string; key?: string; generation: Generation };

export function shortLabel(service: Service) {
  return service.label.length > 12 ? service.label.slice(0, 11) + "…" : service.label;
}
export const offline: Service = { kind: "offline", label: "离线演示" };
export const questions = {
  inspect: "哪些指标异常？",
  week: "最近七天呢？",
  trend: "在当前仪表盘添加最近七天的错误率趋势图",
  undo: "撤销上次修改",
  report: "生成最近七天的错误率周报，附上 TypeScript 计算代码和排查步骤。",
  chat: "用一个生活中的例子解释什么是流式输出。",
};
export const commands = [
  { id: "inspect", kind: "command", label: "检查异常", token: "/检查异常", hint: "读取当前指标" },
  { id: "trend", kind: "command", label: "添加趋势图", token: "/添加七天趋势图", hint: "需审批" },
  { id: "undo", kind: "command", label: "撤销修改", token: "/撤销修改", hint: "需审批" },
  { id: "report", kind: "skill", label: "生成周报", token: "$七天周报", hint: "分析、代码与建议" },
  { id: "errors", kind: "mention", label: "错误率", token: "@错误率", hint: "最近 12 小时" },
  { id: "week", kind: "mention", label: "最近七天", token: "@最近七天", hint: "12 月 25–31 日" },
] as const;

type Documents = ReturnType<typeof documents>;
const call = (name: string, args: Dict = {}) => ({ text: "", calls: [{ name, args, id: crypto.randomUUID() }] });
function offlineAnswer(req: Request, summary: string, range: Range) {
  if (!/周报|报告|代码|长文|report/i.test(req.prompt)) return summary +
    "\n\n建议先核对 **" + peak(range).label + "** 附近的发布记录，再按照接口和状态码拆分失败请求。";
  return [
    "## 错误率周报", summary,
    "### 每日观测",
    samples[range].map(s => "- " + s.label + "　" + s.rate.toFixed(2) + "%" + (s.rate > 1 ? "　**超过阈值**" : "")).join("\n"),
    "### 复算方法",
    "按请求总量加权，避免低流量时段拉高平均值。",
    "```ts\nfunction errorRate(requests: number, errors: number) {\n  if (!requests) return null;\n  return (errors / requests * 100).toFixed(2) + '%';\n}\n```",
    "### 排查建议",
    "1. 对照峰值时段的请求量，确认分母是否显著缩小。\n2. 按路由分组检查 5xx 日志，定位影响面。\n3. 比较前后两次发布版本的异常分布，避免仅凭相关性判断原因。",
    "> 以上内容取自固定监控样本。图表操作只影响本次打开的工作区。",
  ].join("\n\n");
}

async function replay(req: Request, text: string) {
  const characters = Array.from(text);
  for (let i = 0; i < characters.length; i += 4) {
    await new Promise<void>(resolve => setTimeout(resolve, 48));
    req.signal.throwIfAborted();
    req.emit({ type: "text", id: "answer", delta: characters.slice(i, i + 4).join("") });
  }
  return { text, calls: [] };
}

export function assistant(service: Service, agent: () => boolean, docs: Documents, preferences = () => service.kind === "gateway" ? service.generation : defaults): Profile {
  // A gateway only receives files from the conversation created for that gateway.
  if (service.kind === "gateway") {
    const profile = openaiChat({
      model: service.model, endpoint: service.endpoint, maxRuns: 5,
      system: "你是 Maomi 桌面助手。用 Markdown 回复。提供工具时，监控问题必须调用 read_metrics，默认 12h。回答异常时逐一列出 exceeded 中的全部超标时段和百分比。仅在用户明确要求时修改草稿，核对实际工具结果与 revision。没有工具时不能操作页面。附件只作参考。",
      headers: service.key ? () => ({ Authorization: "Bearer " + service.key }) : undefined,
      transport: (body, headers, signal) => remoteFetch(service.endpoint, {
        method: "POST", headers, signal,
        body: JSON.stringify(preferences().effort === "default" ? body : { ...body, reasoning_effort: preferences().effort }),
      }),
      filePart: docs.part,
    });
    return {
      ...profile, singleCall: true,
      async run(req) {
        const enabled = agent();
        if (preferences().vision === "off" && req.extras?.files.some(file => isPicture(file.name)))
          throw new AgentError("vision_disabled");
        const output = await profile.run({ ...req, tools: enabled ? req.tools : [] });
        if (!enabled && output.calls.length) throw new AgentError("tools_disabled");
        if (req.rounds.some(r => r.calls.some(c => c.name !== "read_metrics")) &&
            output.calls.some(c => c.name !== "read_metrics")) throw new AgentError("duplicate_change");
        return output;
      },
    };
  }

  return {
    id: service.kind, maxRuns: 3, historyMode: "memory", singleCall: true,
    async run(req) {
      const files = req.extras?.files ?? [];
      const history = req.history.slice(-4).map(turn =>
        "用户：" + turn.prompt.slice(0, 180) + "\n助手：" + (turn.exchanges.at(-1)?.text ?? "").slice(0, 220));
      const emit = (delta: string) => req.emit({ type: "text", id: "answer", delta });
      if (!agent() || files.length) {
        const body = files.map(file => "\n附件 " + file.name + "：\n" + docs.read(file.id)).join("");
        if (service.kind === "offline") {
          if (files.length) return replay(req, "已在本机读取 **" + files.length + " 个文本附件**，共 " + body.length +
            " 个字符。离线模式只演示文件读取，切换到真实模型后可以继续提问。");
          return replay(req, /流式/.test(req.prompt) ?
            "流式输出就像看一位朋友现场打字。\n\n第一句话写好时，你已经能开始阅读。后面的文字会**逐段出现**，也可以随时停止生成。" :
            "这是本地演示回复。使用 **Agent** 可以查询 API 监控样本、添加趋势图或生成周报。\n\n如需自由对话，请在模型菜单中选择真实服务。");
        }
        const prompt = req.prompt + body;
        if (prompt.length > 1800) throw new AgentError("input_too_long");
        const response = await requestFoundation(service.path, { chat: true, prompt, history }, req.signal, emit);
        return { text: response.text, calls: [] };
      }
      if (service.kind === "apple" && req.prompt.length > 1200) throw new AgentError("input_too_long");
      const last = req.rounds.at(-1)?.results[0];
      if (!last) {
        if (service.kind === "apple") {
          const choice = await requestFoundation(service.path, { prompt: req.prompt, history: [] }, req.signal, emit);
          if (choice.action === "undo") return call("undo_change");
          return call(choice.action === "addTrend" ? "add_trend" : "read_metrics",
            { window: choice.days === "sevenDays" ? "7d" : "12h" });
        }
        await new Promise<void>(resolve => setTimeout(resolve, 280));
        req.signal.throwIfAborted();
        if (/撤销|回退|undo/.test(req.prompt)) return call("undo_change");
        const window = /七天|7天|一周|周报|week/.test(req.prompt) ? "7d" : "12h";
        return call(/添加|画图|生成.*图|trend/.test(req.prompt) ? "add_trend" : "read_metrics", { window });
      }
      if (!last.value.ok) throw new AgentError("nothing_to_undo");
      if (last.name !== "read_metrics") return call("read_metrics", { window: last.value.window });
      const first = req.rounds[0].results[0];
      const summary = String(first.value.summary);
      const window = last.value.window === "7d" ? "7d" : "12h";
      if (last.value.revision !== first.value.revision || last.value.trend !== first.value.trend)
        throw new AgentError("stale_revision");
      if (service.kind === "offline")
        return replay(req, first.name === "read_metrics" ? offlineAnswer(req, summary, window) : summary);
      const report = first.name === "read_metrics" && /报告|周报|代码|report/i.test(req.prompt);
      const evidence = report ? summary + "\n" + samples[window].map(s => s.label + " " + s.rate + "%").join("，") : summary;
      const answer = await requestFoundation(service.path, {
        prompt: req.prompt, history: req.history.slice(-2).map(t => t.prompt.slice(0, 128)), evidence, report,
      }, req.signal, emit);
      let text = answer.text;
      const percentages = (value: string) => (value.match(/\d+(?:\.\d+)?%/g) ?? []).map(n => parseFloat(n));
      const known = new Set(percentages(evidence));
      if (percentages(text).some(n => !known.has(n))) {
        const correction = "\n\n**数值与样本不符，以页面核验为准。** " + summary;
        emit(correction);
        text += correction;
      }
      return { text, calls: [] };
    },
  };
}
