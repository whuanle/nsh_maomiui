import { ComposerEditor, type EditorProps } from "./composer-view";
import { cleanup, Clipboard, effect, token, computed, List, signal, untracked, type JSX, type ListRef } from "nsh";
import { Button, Svg, defineStyledComponent, type TailwindProps, useAccessibility, Text, Image, View, withComponentStyles } from "maomi-ui";
import { TextView as NativeTextView } from "nsh/base";
import { isObject, type MessageExtras, type Part, type Permission, type Task } from "./ai/index.ts";
import { canRetry, canRevise, type ChatRow, type ChatView } from "./runtime";

export interface ChatLabels {
  send: string;
  stop: string;
  prompt: string;
  latest: string;
  assistant: string;
  approve: string;
  deny: string;
  pending: string;
  done: string;
  failed: string;
  cancelled: string;
  incomplete: string;
  unknown: string;
  needs_input: string;
  storage: string;
  retry: string;
  approved: string;
  denied: string;
  copy: string;
  copyQuestion: string;
  copyAnswer: string;
  copied: string;
  requested: string;
  copyFailed: string;
  edit: string;
  editing: string;
  cancel: string;
  branch: string;
  branches: string;
  process: string;
  steps: string;
  hasError: string;
  active: string;
  thinking: string;
  thinkingStep: string;
  permission: string;
  responding: string;
  connecting: string;
  executing: string;
  seconds: string;
  compacting: string;
  compacted: string;
  fallback: string;
  notCompacted: string;
  contextError: string;
  errors?: Record<string, string>;
}
export const zh: ChatLabels = {
  send: "发送",
  stop: "停止",
  prompt: "输入问题或操作指令",
  latest: "回到最新 ↓",
  assistant: "助手",
  approve: "允许",
  deny: "拒绝",
  pending: "等待确认",
  done: "已完成",
  failed: "执行失败",
  cancelled: "已停止",
  incomplete: "未完成",
  unknown: "结果待核实",
  needs_input: "需要补充信息",
  storage: "记录保存失败",
  retry: "重试",
  copy: "复制",
  copyQuestion: "复制问题",
  copyAnswer: "复制回答",
  copied: "已复制",
  requested: "已请求复制",
  copyFailed: "复制失败",
  edit: "编辑",
  editing: "编辑最后一条提问",
  cancel: "取消",
  branch: "新建分支",
  branches: "对话分支",
  process: "执行过程",
  steps: "步",
  hasError: "过程有异常",
  active: "进行中",
  thinking: "正在思考",
  thinkingStep: "思考",
  permission: "操作确认",
  responding: "正在回答",
  connecting: "正在处理",
  executing: "正在执行",
  seconds: "秒",
  compacting: "正在压缩上下文",
  compacted: "上下文已压缩 · 原消息保留",
  fallback: "压缩失败 · 仅使用近期消息",
  notCompacted: "压缩未完成",
  contextError: "缺少原始上下文，无法创建分支",
  approved: "已授权",
  denied: "已拒绝",
  errors: {
    timeout: "等待超时，请核对操作结果后重试。",
    model_failed: "模型未能完成回答，请稍后重试。",
    invalid_frame: "模型响应格式异常，请重试。",
    attachments_unsupported: "当前模型不支持附件。",
    execution_failed: "执行中断，请检查连接和当前页面。",
  },
};
type Display = {
  copy?: (value: string) => Promise<"written" | "failed" | "requested">;
  labels?: ChatLabels;
  renderPart?: (part: Part, task: Task) => JSX.Element | undefined;
  /** Add citations or verified receipts once the turn settles, without replacing the streaming text view. */
  renderResult?: (task: Task) => JSX.Element;
  toolLabel?: (name: string) => string;
  onLink?: (url: string) => void;
};
const TextView = /* @__PURE__ */ withComponentStyles("TextView", NativeTextView, "classes");
export function MarkdownPart(props: { text: string; streaming?: boolean; onLink?: (url: string) => void }) {
  return (
    <TextView
      class="text-foreground"
      markdown={props.text}
      links="report"
      selectable
      options={{ streaming: props.streaming, html: false, mdx: false, images: false }}
      onLinkPress={(e) => props.onLink?.(e.url)}
    />
  );
}
export function ToolCallCard(p: { name: string; status: string; failed?: boolean }) {
  return (
    <View class="flex-row items-center gap-2 rounded-lg bg-secondary px-3 py-2">
      <Text color={p.failed ? "danger" : "primary"}>{p.failed ? "!" : "◇"}</Text>
      <Text color="default" class="flex-1" variant="body">
        {p.name}
      </Text>
      <Text class="text-muted-foreground" variant="caption">
        {p.status}
      </Text>
    </View>
  );
}
export function ApprovalCard(p: {
  request: Permission;
  title?: string;
  onDecision: (id: string, value: boolean) => void;
  labels?: ChatLabels;
  children?: JSX.Element;
}) {
  const labels = () => p.labels ?? zh;
  return (
    <View class="gap-3 rounded-2xl border border-border bg-card p-4 shadow-sm">
      <Text color="default" variant="subtitle" class="font-semibold">
        {p.title ?? labels().pending + " · " + p.request.call.name}
      </Text>
      <Text color="default" variant="body">
        {p.request.resource + " · v" + p.request.revision}
      </Text>
      {p.children ?? <Text color="default">{JSON.stringify(p.request.call.args)}</Text>}
      <View class="flex-row justify-end gap-2">
        <Button
          appearance="secondary"
          label={labels().deny}
          testID="chat-deny"
          onPress={() => p.onDecision(p.request.operationId, false)}
        />
        <Button
          appearance="primary"
          label={labels().approve}
          testID="chat-approve"
          onPress={() => p.onDecision(p.request.operationId, true)}
        />
      </View>
    </View>
  );
}
const icons = {
  copy: "M8 8H20V21H8ZM4 16V4H15",
  edit: "M4 16L16 4L20 8L8 20H4ZM13 7L17 11",
  retry: "M4 10A8 8 0 1 1 6 18M4 4V10H10",
  branch: "M6 3V15M6 15Q6 11 12 11T18 7V6M3 18a3 3 0 1 0 6 0a3 3 0 1 0 -6 0M15 4a3 3 0 1 0 6 0a3 3 0 1 0 -6 0",
  check: "M4 12L10 18L20 6",
  down: "M5 9L12 16L19 9",
  up: "M5 15L12 8L19 15",
};
function ActionIcon(p: { name: keyof typeof icons }) {
  return (
    <Svg
      alt=""
      style={{ width: 15, height: 15 }}
      xml={
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="' +
        icons[p.name] +
        '" fill="none" stroke="' +
        token("muted-foreground") +
        '" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"/></svg>'
      }
    />
  );
}
export function ThinkingDots() {
  const a11y = useAccessibility();
  const pulse = signal(0);
  effect(() => {
    if (a11y.reducedMotion) return;
    const timer = setInterval(() => pulse.update((n) => (n + 1) % 4), 220);
    cleanup(() => clearInterval(timer));
  });
  return (
    <View class="flex-row gap-1 items-center" style={{ height: 16 }} accessibilityElementsHidden>
      {[0, 1, 2].map((i) => (
        <View
          class="bg-primary rounded-full"
          style={{
            width: 5,
            height: 5,
            opacity: a11y.reducedMotion || pulse() === i ? 1 : 0.28,
            transitionProperty: "opacity",
            transitionDuration: a11y.duration(190),
          }}
        />
      ))}
    </View>
  );
}
function CopyButton(p: {
  id: string;
  value: string;
  labels: ChatLabels;
  copy?: Display["copy"];
  prompt?: boolean;
}) {
  const state = signal("");
  let timer: ReturnType<typeof setTimeout> | undefined,
    ticket = 0;
  cleanup(() => {
    ticket++;
    if (timer !== undefined) clearTimeout(timer);
  });
  async function copy() {
    const id = p.id;
    const call = ++ticket;
    let result;
    try {
      result = await (p.copy ?? ((v: string) => Clipboard.writeText(v)))(p.value);
    } catch {
      result = "failed";
    }
    if (call !== ticket || p.id !== id) return;
    state.set(result);
    if (timer !== undefined) clearTimeout(timer);
    timer = setTimeout(() => state.set(""), 1800);
  }
  return (
    <Button
      size="small"
      appearance="subtle"
      testID={p.prompt ? "chat-copy-question" : "chat-copy-answer"}
      onPress={copy}
      accessibilityLabel={p.prompt ? p.labels.copyQuestion : p.labels.copyAnswer}
      iconStart={<ActionIcon name={state() === "written" ? "check" : "copy"} />}
      label={
        state() === "written"
          ? p.labels.copied
          : state() === "requested"
            ? p.labels.requested
            : state() === "failed"
              ? p.labels.copyFailed
              : p.labels.copy
      }
    />
  );
}
const processPart = (part: Part) =>
  ["thinking", "command", "tool", "approval", "activity"].includes(part.kind) || part.interim;
const failedStep = (part: Part) =>
  ["failed", "denied", "unknown"].includes(part.text) || (isObject(part.data) && part.data.ok === false);
function Process(p: Display & { task: Task; steps: Part[]; running: boolean }) {
  const l = () => p.labels ?? zh;
  const override = signal<{ id: string; open: boolean } | undefined>(undefined);
  const trouble = () => p.steps.some(failedStep);
  const expanded = () => (override()?.id === p.task.id ? !!override()?.open : p.running || trouble());
  const duration = (s: Part) =>
    s.ended !== undefined && s.started !== undefined && s.ended - s.started >= 100
      ? " · " + ((s.ended - s.started) / 1000).toFixed(1) + " " + l().seconds
      : "";
  const name = (s: Part) =>
    s.kind === "thinking"
      ? l().thinkingStep
      : s.kind === "approval"
        ? l().permission
        : s.kind === "command"
          ? "> " + s.name
          : (p.toolLabel?.(s.name ?? s.kind) ?? s.name ?? s.kind);
  function status(s: Part) {
    if (s.text === "pending") return l().pending;
    if (s.text === "running")
      return p.running
        ? (s.kind === "tool" || s.kind === "command") && p.task.progress !== undefined
          ? Math.floor(100 * p.task.progress) + "%"
          : l().active
        : l().incomplete;
    if (s.text === "approved" || s.text === "denied" || s.text === "cancelled" || s.text === "unknown")
      return l()[s.text];
    return failedStep(s) ? l().failed : l().done;
  }
  const summary = () => {
    const thought = p.steps.find((s) => s.kind === "thinking");
    const count = p.steps.filter((s) => s.kind !== "thinking" && !s.interim).length;
    return (
      (trouble() ? l().hasError : l().process) +
      (count ? " · " + count + " " + l().steps : "") +
      (thought && duration(thought) ? " · " + l().thinkingStep + duration(thought).slice(2) : "")
    );
  };
  return (
    <View class="gap-1">
      <View class="self-start">
        <Button
          testID="chat-process"
          appearance="subtle"
          size="small"
          expanded={expanded()}
          label={summary()}
          iconEnd={<ActionIcon name={expanded() ? "up" : "down"} />}
          onPress={() => override.set({ id: p.task.id, open: !expanded() })}
        />
      </View>
      {expanded() ? (
        <View class="ml-3 border-l border-border pl-3 gap-2 py-1">
          {p.steps.map(
            (step) =>
              p.renderPart?.(step, p.task) ??
              (step.interim ? (
                <Text variant="body" class="text-muted-foreground">
                  {step.text}
                </Text>
              ) : (
                <View class="flex-row gap-2 items-center">
                  <View
                    class={failedStep(step) ? "rounded-full bg-destructive" : "rounded-full bg-primary"}
                    style={{ width: 5, height: 5, opacity: step.text === "running" ? 1 : 0.5 }}
                  />
                  <Text color="default" class="flex-1" variant="body">
                    {name(step)}
                  </Text>
                  <Text
                    variant="caption"
                    color={failedStep(step) ? "danger" : undefined}
                    class="text-muted-foreground"
                  >
                    {status(step) + duration(step)}
                  </Text>
                </View>
              ))
          )}
        </View>
      ) : null}
    </View>
  );
}
export function ContextNotice(p: { part: Part; labels: ChatLabels; running: boolean }) {
  const label = () =>
    p.part.text === "running" && p.running
      ? p.labels.compacting
      : p.part.text === "done"
        ? p.labels.compacted
        : p.part.text === "failed" && isObject(p.part.data)
          ? p.labels.fallback
          : p.labels.notCompacted;
  return (
    <View class="flex-row items-center gap-3 py-1">
      <View class="flex-1 bg-border" style={{ height: 1 }} />
      <Text variant="caption" class="text-muted-foreground" accessibilityLiveRegion="polite">
        {label()}
      </Text>
      <View class="flex-1 bg-border" style={{ height: 1 }} />
    </View>
  );
}
export function ChatMessage(
  p: Display & { task: Task; view?: ChatView; last?: boolean; onRetry?: (text: string) => void }
) {
  const labels = () => p.labels ?? zh;
  const status = () => p.task.status;
  const running = () => status() === "running" || status() === "waiting";
  function content(index: number) {
    const current = () => p.task.parts[index];
    const part = untracked(current);
    const custom = p.renderPart?.(part, p.task);
    if (custom !== undefined) return custom;
    if (part.kind === "text")
      return (
        <MarkdownPart
          text={current()?.text ?? ""}
          streaming={running() && index === p.task.parts.length - 1}
          onLink={p.onLink}
        />
      );
    if (part.kind === "display" && isObject(part.data)) {
      const data = part.data;
      const title = typeof data.title === "string" ? data.title : part.name;
      if (part.name === "ui_show_document" && typeof data.content === "string")
        return (
          <View class="gap-2 rounded-xl border border-border p-3">
            <Text color="default" variant="subtitle">
              {title}
            </Text>
            <MarkdownPart text={data.content} onLink={p.onLink} />
          </View>
        );
      if (part.name === "ui_show_code" && typeof data.code === "string") {
        const fence = "`".repeat((data.code.match(/`+/g) ?? []).reduce((n, v) => Math.max(n, v.length + 1), 3));
        const language = typeof data.language === "string" && /^[\w+-]+$/.test(data.language) ? data.language : "";
        return (
          <View class="gap-2">
            <Text color="default" variant="subtitle">
              {title}
            </Text>
            <MarkdownPart text={fence + language + "\n" + data.code + "\n" + fence} />
          </View>
        );
      }
    }
    const bad = part.text === "failed" || part.text === "denied" || (isObject(part.data) && part.data.ok === false);
    const name = part.name ?? part.kind;
    return (
      <ToolCallCard
        name={p.toolLabel?.(name) ?? name}
        failed={bad}
        status={bad ? labels().failed : part.text === "pending" ? labels().pending : labels().done}
      />
    );
  }
  // A growing Markdown string keeps its native view and selection. Rebuild slots on structure changes only.
  const slots = computed(
    () =>
      p.task.parts
        .flatMap((part, i) => processPart(part) || part.kind === "compaction" ? [] : [{
          i,
          key: p.task.id + "/" + part.id,
          payload: part.kind === "text" && !p.renderPart ? "" : JSON.stringify(part),
        }]),
    {
      equals: (a, b) =>
        a.length === b.length && a.every((v, i) => v.i === b[i].i && v.key === b[i].key && v.payload === b[i].payload),
    }
  );
  const steps = computed(() => p.task.parts.filter(processPart), {
    equals: (a, b) =>
      !p.renderPart &&
      a.length === b.length &&
      a.every(
        (v, i) =>
          v.id === b[i].id &&
          v.kind === b[i].kind &&
          v.name === b[i].name &&
          v.text === b[i].text &&
          v.started === b[i].started &&
          v.ended === b[i].ended &&
          failedStep(v) === failedStep(b[i])
      ),
  });
  const notices = computed(() => p.task.parts.filter((s) => s.kind === "compaction"), {
    equals: (a, b) => JSON.stringify(a) === JSON.stringify(b),
  });
  const answer = () =>
    p.task.parts
      .filter((s) => s.kind === "text" && !s.interim)
      .map((s) => s.text)
      .join("\n\n");
  const statusText = () => {
    const s = status();
    if (s === "completed") return labels().done;
    if (s === "waiting") return labels().pending;
    if (s !== "running") return labels()[s];
    const active = p.task.parts.findLast((step) => step.text === "running" && step.kind !== "text");
    if (active?.kind === "thinking") return labels().thinking;
    if (active?.kind === "tool" || active?.kind === "command") return labels().executing;
    return !active && p.task.parts.at(-1)?.kind === "text" ? labels().responding : labels().connecting;
  };
  const revisable = () => p.view?.supported && canRevise(p.task);
  const disabled = () => p.view?.busy() || p.view?.editing();
  return (
    <View class="gap-2 py-4">
      <View class="self-end rounded-2xl bg-secondary px-4 py-3 gap-2" style={{ maxWidth: "88%" }}>
        {p.task.extras?.files.map((file) => {
          const options = p.view?.composer().options.files;
          const src = options?.thumbnail?.(file);
          if (src && options?.onPreview) return (
            <View role="button" testID="chat-preview-sent" accessibilityLabel={"预览 " + file.name}
              focusable class="gap-1" style={{ cursor: "pointer" }} onPress={() => options.onPreview?.(file)}>
              <Image src={src} alt={file.name} objectFit="contain" style={{ width: 142, height: 92, borderRadius: 8 }} />
              <Text variant="caption" class="text-muted-foreground" style={{ numberOfLines: 1 }}>{file.name}</Text>
            </View>
          );
          return (
            <View class="flex-row gap-2 items-center">
              {src ? <Image src={src} alt={file.name} style={{ width: 40, height: 40 }} /> : null}
              <Text variant="caption" class="text-muted-foreground" style={{ flexShrink: 1 }}>
                {"附件 · " + file.name}
              </Text>
            </View>
          );
        })}
        {p.task.prompt ? (
          <Text color="default" variant="body">
            {p.task.prompt}
          </Text>
        ) : null}
      </View>
      <View class="self-end flex-row items-center">
        {p.task.prompt ? (
          <CopyButton id={p.task.id} labels={labels()} value={p.task.prompt} copy={p.copy} prompt />
        ) : null}
        {revisable() && p.last ? (
          <Button
            testID="chat-edit"
            label={labels().edit}
            iconStart={<ActionIcon name="edit" />}
            size="small"
            appearance="subtle"
            disabled={disabled()}
            onPress={() => p.view?.beginEdit(p.task)}
          />
        ) : null}
      </View>
      {notices().map((part) => (
        <ContextNotice part={part} labels={labels()} running={running()} />
      ))}
      <View class="flex-row items-center gap-2 pt-2">
        <View class="rounded-full items-center justify-center bg-primary" style={{ width: 24, height: 24 }}>
          <Text class="text-primary-foreground" variant="subtitle">
            ✦
          </Text>
        </View>
        <Text color="default" variant="body" class="font-semibold">
          {labels().assistant}
        </Text>
        <Text variant="caption" class="text-muted-foreground" accessibilityLiveRegion="polite">
          {statusText()}
        </Text>
        {status() === "running" ? <ThinkingDots /> : null}
      </View>
      {steps().length &&
      !(steps().length === 1 && steps()[0].kind === "thinking" && steps()[0].text === "running") ? (
        <Process
          steps={steps()}
          task={p.task}
          running={running()}
          labels={p.labels}
          renderPart={p.renderPart}
          toolLabel={p.toolLabel}
        />
      ) : null}
      {slots().map((slot) => content(slot.i))}
      {!running() && p.renderResult ? p.renderResult(p.task) : null}
      {p.task.error && p.task.error !== "cancelled" ? (
        <Text variant="caption" color="danger">
          {p.task.error === "denied" ? labels().denied : labels().errors?.[p.task.error] ?? p.task.error}
        </Text>
      ) : null}
      {!running() ? (
        <View class="flex-row items-center">
          {answer() ? <CopyButton id={p.task.id} labels={labels()} value={answer()} copy={p.copy} /> : null}
          {(p.onRetry || p.view?.supported) && canRetry(p.task) ? (
            <Button
              testID="chat-retry"
              size="small"
              appearance="subtle"
              disabled={disabled()}
              iconStart={<ActionIcon name="retry" />}
              label={labels().retry}
              onPress={() => {
                if (p.view) void p.view.retry(p.task);
                else p.onRetry?.(p.task.prompt);
              }}
            />
          ) : null}
          {revisable() && status() === "completed" ? (
            <Button
              testID="chat-branch"
              size="small"
              appearance="subtle"
              disabled={disabled()}
              iconStart={<ActionIcon name="branch" />}
              label={labels().branch}
              onPress={() => void p.view?.branch(p.task)}
            />
          ) : null}
        </View>
      ) : null}
    </View>
  );
}
export function ChatTimeline(
  p: Display & {
    rows: readonly ChatRow[];
    view?: ChatView;
    onLoadBefore?: () => void;
    onRetry?: (text: string) => void;
    empty?: JSX.Element;
  }
) {
  let list: ListRef | undefined;
  const away = signal(false);
  return (
    <View class="flex-1">
      <List
        each={p.rows}
        ref={(v) => {
          list = v;
        }}
        testID="chat-timeline"
        style={{ flex: 1 }}
        contentStyle={{ paddingHorizontal: 10 }}
        initialScrollAtEnd
        keyExtractor={(row) => row.id}
        estimatedItemSize={160}
        onLoadMoreAtStart={p.onLoadBefore}
        maintainVisibleContentPosition={{ autoscrollToBottomThreshold: 48 }}
        onScroll={(e) => away.set(e.contentSize.height - e.size.height - e.offset.y > 48)}
        empty={p.empty}
      >
        {(row) => (
          <ChatMessage
            task={row().task()}
            view={p.view}
            last={row().id === p.rows.at(-1)?.id}
            copy={p.copy}
            labels={p.labels}
            renderPart={p.renderPart}
            renderResult={p.renderResult}
            toolLabel={p.toolLabel}
            onLink={p.onLink}
            onRetry={p.onRetry}
          />
        )}
      </List>
      {away() ? (
        <View style={{ position: "absolute", right: 12, bottom: 8 }}>
          <Button testID="chat-latest" size="small" label={(p.labels ?? zh).latest} onPress={() => list?.scrollToEnd()} />
        </View>
      ) : null}
    </View>
  );
}
export interface ComposerProps extends EditorProps {
  onSubmit: (value: string, extras?: MessageExtras) => void;
  onStop: () => void;
  labels?: ChatLabels;
}
export function ChatComposer(p: ComposerProps) {
  const labels = () => p.labels ?? zh;
  const invalid = () => p.controller?.blocked() || (!p.value.trim() && !p.controller?.files().length);
  function submit() {
    if (!p.disabled && !p.busy && !invalid()) p.onSubmit(p.value, p.controller?.extras(p.value));
  }
  const press = () => {
    if (!p.disabled) {
      if (p.busy) p.onStop();
      else submit();
    }
  };
  return (
    <ComposerEditor
      {...p}
      hint={labels().prompt}
      submit={submit}
      sendButton={
        p.renderSubmit?.({
          busy: p.busy,
          disabled: !!p.disabled || (!p.busy && invalid()),
          label: p.busy ? labels().stop : labels().send,
          press,
        }) ?? (
          <Button
            testID="chat-send"
            class="rounded-full"
            appearance="primary"
            label={p.busy ? labels().stop : labels().send}
            disabled={p.disabled || (!p.busy && invalid())}
            onPress={press}
          />
        )
      }
    />
  );
}
export type ChatPanelProps = TailwindProps & Display &
    Pick<
      EditorProps,
      "footerStart" | "footerEnd" | "aboveInput" | "placeholder" | "renderSuggestion" | "renderSubmit"
      | "composerStyle" | "composerFocusStyle" | "minRows"
    > & { view: ChatView; empty?: JSX.Element; actions?: JSX.Element; approval?: JSX.Element; toolbarClass?: string };

/** The frame and contextual bars can be styled without recoloring the conversation. */
export const ChatPanel = /* @__PURE__ */ defineStyledComponent<ChatPanelProps>("chat.Panel", ["toolbarClass"], p => {
  return (
    <View class={"flex-1 gap-2 " + (p.class ?? "")} classList={p.classList}>
      {p.view.versions().length > 1 ? (
        <View class={"flex-row items-center justify-between bg-secondary rounded-lg px-3 py-1 " + (p.toolbarClass ?? "")}>
          <Text color="default" variant="caption">
            {(p.labels ?? zh).branches}
          </Text>
          <VersionPicker
            items={p.view.versions()}
            selectedKey={p.view.threadId()}
            onSelectedKeyChange={p.view.switchTo}
            disabled={p.view.busy() || p.view.editing()}
          />
        </View>
      ) : null}
      <ChatTimeline
        rows={p.view.rows()}
        onLoadBefore={p.view.loadBefore}
        empty={p.empty}
        labels={p.labels}
        renderPart={p.renderPart}
        renderResult={p.renderResult}
        onLink={p.onLink}
        toolLabel={p.toolLabel}
        view={p.view}
        copy={p.copy}
      />
      {p.approval}
      {p.view.error() ? (
        <Text color="danger">
          {p.view.error() === "storage_failed"
            ? (p.labels ?? zh).storage
            : p.view.error() === "missing_provider_context"
              ? (p.labels ?? zh).contextError
              : p.view.error()}
        </Text>
      ) : null}
      {p.view.editing() ? (
        <View class={"flex-row items-center justify-between bg-secondary rounded-lg px-3 py-1 " + (p.toolbarClass ?? "")}>
          <Text color="default" variant="body">
            {(p.labels ?? zh).editing}
          </Text>
          <Button
            size="small"
            appearance="subtle"
            label={(p.labels ?? zh).cancel}
            testID="chat-cancel-edit"
            onPress={p.view.cancelEdit}
          />
        </View>
      ) : null}
      <ChatComposer
        controller={p.view.composer()}
        composerStyle={p.composerStyle}
        composerFocusStyle={p.composerFocusStyle}
        minRows={p.minRows}
        renderSubmit={p.renderSubmit}
        footerStart={p.footerStart}
        footerEnd={p.footerEnd}
        aboveInput={p.aboveInput}
        placeholder={p.placeholder}
        renderSuggestion={p.renderSuggestion}
        value={p.view.draft()}
        busy={p.view.busy()}
        onChange={p.view.edit}
        onStop={p.view.stop}
        onSubmit={p.view.send}
        actions={p.view.editing() ? undefined : p.actions}
        labels={p.labels}
      />
    </View>
  );
});
export interface ConversationItem {
  id: string;
  title: string;
  hint?: string;
}
export function ConversationList(props: {
  items: readonly ConversationItem[];
  selectedKey: string;
  onSelectedKeyChange: (id: string) => void;
  onLoadMore?: () => void;
  disabled?: boolean;
  itemClass?: string;
}) {
  return (
    <List
      each={props.items}
      keyExtractor={(item) => item.id}
      onLoadMore={props.onLoadMore}
      estimatedItemSize={44}
      testID="chat-conversations"
      style={{ flex: 1 }}
    >
      {(item) => (
        <View class="gap-1 py-1">
          <Button
            class={props.itemClass}
            testID={"chat-conversation-" + item().id}
            selected={props.selectedKey === item().id}
            disabled={props.disabled}
            label={item().title}
            appearance={props.selectedKey === item().id ? "secondary" : "subtle"}
            onPress={() => props.onSelectedKeyChange(item().id)}
          />
          {item().hint ? (
            <Text variant="caption" class="text-muted-foreground px-3">
              {item().hint}
            </Text>
          ) : null}
        </View>
      )}
    </List>
  );
}
export function VersionPicker(p: {
  items: readonly string[];
  selectedKey: string;
  onSelectedKeyChange: (key: string) => void;
  disabled?: boolean;
}) {
  const index = () => p.items.indexOf(p.selectedKey);
  return (
    <View class="flex-row gap-2 items-center">
      <Button
        testID="chat-prev"
        label="‹"
        size="small"
        appearance="subtle"
        accessibilityLabel="上一版"
        disabled={p.disabled || index() <= 0}
        onPress={() => p.onSelectedKeyChange(p.items[index() - 1])}
      />
      <Text color="default" variant="caption">
        {index() + 1 + " / " + p.items.length}
      </Text>
      <Button
        testID="chat-next"
        label="›"
        size="small"
        appearance="subtle"
        accessibilityLabel="下一版"
        disabled={p.disabled || index() < 0 || index() + 1 >= p.items.length}
        onPress={() => p.onSelectedKeyChange(p.items[index() + 1])}
      />
    </View>
  );
}
export interface Attachment {
  id: string;
  label: string;
  state: "ready" | "uploading" | "failed";
  hint?: string;
}
export function AttachmentTray(p: {
  items: readonly Attachment[];
  disabled?: boolean;
  onRemove?: (id: string) => void;
}) {
  return (
    <View class="gap-1">
      {p.items.map((item) => (
        <View class="flex-row items-center bg-secondary rounded-lg px-3 py-1 gap-2">
          <Text color="default" class="flex-1" variant="body">
            {item.label}
          </Text>
          <Text variant="caption" color={item.state === "failed" ? "danger" : "default"}>
            {item.hint ?? item.state}
          </Text>
          {p.onRemove ? (
            <Button
              size="small"
              label="×"
              accessibilityLabel={"移除 " + item.label}
              disabled={p.disabled}
              appearance="subtle"
              onPress={() => p.onRemove?.(item.id)}
            />
          ) : null}
        </View>
      ))}
    </View>
  );
}
export function SourceList(p: {
  sources: readonly { id: string; title: string; location?: string }[];
  onOpen: (id: string) => void;
}) {
  return (
    <View class="gap-1">
      {p.sources.map((s, i) => (
        <View class="self-start">
          <Button
            size="small"
            variant="link"
            label={"[" + (i + 1) + "] " + s.title + (s.location ? " · " + s.location : "")}
            onPress={() => p.onOpen(s.id)}
          />
        </View>
      ))}
    </View>
  );
}
