import { spawn } from "process";
import { AgentError, type Dict, type Profile } from "maomi-ui-chat/ai";

interface Input {
  prompt: string;
  history: string[];
  evidence?: string;
  chat?: boolean;
  report?: boolean;
}

/** The host grants execution of this exact binary. No prompt passes through a shell or argv. */
export function requestFoundation(path: string, input: Input, signal: AbortSignal, emit: (delta: string) => void) {
  return new Promise<{ action?: string; days?: string; text: string }>((resolve, reject) => {
    signal.throwIfAborted();
    const child = spawn(path, [], { stdin: "pipe", lines: true, timeoutMs: 45000 });
    let ended = false;
    let failure = "";
    let text = "";
    let action: string | undefined, days: string | undefined;
    const abort = () => child.kill();
    signal.addEventListener("abort", abort, { once: true });
    child.on("exit", result => {
      signal.removeEventListener("abort", abort);
      child.dispose();
      if (signal.aborted) reject(new AgentError("cancelled"));
      else if (result.errorCode === "ETIMEDOUT") reject(new AgentError("timeout"));
      else if (failure || !ended || result.code !== 0 || (!text && !action)) reject(new AgentError(failure || "model_failed"));
      else resolve({ action, days, text });
    });
    child.on("stdout", line => {
      if (failure || signal.aborted) return;
      try {
        const event = JSON.parse(line);
        if (ended) throw Error();
        if (event.type === "end") ended = true;
        else if (event.type === "tool" && !input.chat && !input.evidence && !action &&
          ["inspect", "addTrend", "undo"].includes(event.action) && ["current", "sevenDays"].includes(event.days)) {
          action = event.action;
          days = event.days;
        } else if (event.type === "text" && (input.chat || input.evidence) && typeof event.delta === "string" && text.length < 8192) {
          text += event.delta;
          emit(event.delta);
        } else {
          failure = event.error === "model_unavailable" ? event.error : "model_failed";
          abort();
        }
      } catch {
        failure = "invalid_frame";
        abort();
      }
    });
    try {
      child.write(JSON.stringify(input));
      child.end();
    } catch { failure = "model_failed"; abort(); }
  });
}

const call = (name: string, args: Dict) => ({ id: crypto.randomUUID(), name, args });

/** The model proposes one action. Only the runtime can authorize it. Validate the new revision before answering. */
export function foundationProfile(path: string): Profile {
  return {
    id: "apple-foundation/dashboard-v1", historyMode: "memory", taskProtocol: true, maxRuns: 3, singleCall: true,
    async run(req) {
      if (req.extras?.files.length) throw new AgentError("attachments_unsupported");
      const input: Input = {
        prompt: req.prompt.slice(0, 1000),
        // The current tool is the sole source of numbers, including on follow-ups.
        history: req.history.slice(-2).map(t => {
          const previous = t.exchanges.at(-1)?.text ?? "";
          return t.prompt.slice(0, 160) + (previous.includes("错误率") ? "（指标：错误率）" : "");
        }),
      };
      const last = req.rounds.at(-1)?.results[0];
      if (!last) {
        const choice = await requestFoundation(path, input, req.signal, () => {});
        const tool = choice.action === "undo" ? "fe_undo_design" :
          choice.action === "addTrend" ? "fe_apply_design" : "fe_validate_design";
        const args: Dict = tool === "fe_undo_design" ? {} : { window: choice.days === "sevenDays" ? "7d" : "12h" };
        return { text: "", calls: [call(tool, args)] };
      }
      if (!last.value.ok) throw new AgentError("dashboard_unchanged");
      if (last.name !== "fe_validate_design") {
        return { text: "", calls: [call("fe_validate_design", { window: last.value.window })] };
      }
      const evidence = String(last.value.summary);
      const edit = req.rounds[0].results[0];
      const operation = edit.name === "fe_apply_design" ? "已添加" + last.value.period + "错误率趋势图。" :
        edit.name === "fe_undo_design" ? "已撤销上次修改。" : "";
      const answer = await requestFoundation(path, { ...input, evidence: operation || evidence }, req.signal,
        delta => req.emit({ type: "text", id: "answer", delta }));
      // Keep page state authoritative. If percentages disagree, show only the exact validated result.
      const known = new Set(evidence.match(/\d+(?:\.\d+)?%/g) ?? []);
      const accurate = (answer.text.match(/\d+(?:\.\d+)?%/g) ?? []).every(v => known.has(v));
      const facts = operation ? "图表" + (edit.name === "fe_apply_design" ? "已更新" : "已还原") :
        String(last.value.period) + " · 峰值 " + last.value.peak;
      const verified = accurate ? answer.text : "模型返回的数值与样本不符，以下为页面原始数据。\n\n" + evidence;
      return { text: "", calls: [call("fe_complete_task", {
        status: "completed", kind: "analysis", summary: verified + "\n\n**草稿 v" + last.value.revision + " 已核验** · " + facts,
        evidenceCallIds: [last.id],
      })] };
    },
  };
}
