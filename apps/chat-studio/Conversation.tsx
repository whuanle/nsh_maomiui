import { cleanup, token, windowSize } from "nsh";
import { Button, Dialog, Image, Text, View, useLayoutWidth } from "maomi-ui";
import { ApprovalCard, ChatPanel, ChatTimeline, VersionPicker, zh } from "maomi-ui-chat";
import { Icon, Logo, ToolButton, type Glyph } from "./Icons";
import { dark, hovered, SmallIcon } from "./GenerationControls";
import { PopupHost, type PopupLayer } from "./ComposerPopup";
import { ModelPicker } from "./ModelPicker";
import { VoiceInput } from "./VoiceInput";
import { dictationPath } from "./connections";
import { visionModes } from "./generation";
import { Result } from "./Inspector";
import { networkErrors, questions, type Service } from "./services";
import { period, toolNames, type Range } from "./dashboard";
import type { Workspace } from "./workspace";

const labels = {
  ...zh, assistant: "Maomi", errors: {
    ...zh.errors,
    ...networkErrors,
    model_unavailable: "本机模型不可用。请检查 Apple Intelligence 设置，或切换到离线演示。",
    model_failed: "本机模型生成失败。请缩短内容或换个问法再试。",
    input_too_long: "超出本机模型的输入预算，请缩短问题或附件。",
    nothing_to_undo: "当前草稿没有可撤销的修改。",
    missing_file: "无法读取附件，请重新选择文件。",
    vision_disabled: "这条消息含有图片，请在输入框的模型设置中开启视觉输入后重试。",
    tools_disabled: "当前是纯对话模式，已阻止工具请求。",
    stale_revision: "草稿已在其他会话中修改，请重新核对。",
    duplicate_change: "已阻止本轮重复修改，请核对右侧草稿。",
    missing_terminal: "连接中断，响应未完成。请检查网络。",
    invalid_tool_sequence: "工具请求不完整，本次调用未执行。请检查连接后重试。",
    invalid_tool_call: "模型提供的参数无效，工具没有执行。",
    multiple_tool_calls: "本次只允许逐步执行工具，请重试。",
    invalid_json: "未能解析工具参数，请重试。",
    stream_error: "网关中断了本次生成，请稍后重试。",
    http_400: "服务不接受请求。请核对模型 ID、思考深度和图片或工具支持。",
    http_404: "没有找到对话接口或模型，请在模型连接中核对配置。",
    http_401: "认证失败，请在模型连接中检查 API Key。",
    http_403: "无权使用此模型，请检查 API Key 和访问权限。",
    http_429: "网关请求过于频繁，请稍后重试。",
  },
};
function PhotoPreview(p: { file: File; close: () => void }) {
  const url = URL.createObjectURL(p.file);
  cleanup(() => URL.revokeObjectURL(url));
  return (
    <Dialog testID="photo-viewer" role="dialog" size="large" open onOpenChange={open => { if (!open) p.close(); }}>
      <View class="flex-row items-center gap-2">
        <Text color="default" class="flex-1 font-semibold" variant="body" style={{ numberOfLines: 1 }}>{p.file.name}</Text>
        <ToolButton id="close-preview" label="关闭图片" icon="close" press={p.close} />
      </View>
      <Image alt={p.file.name} src={url} objectFit="contain" style={{ width: "100%", height: Math.min(420, windowSize().height * 0.59) }} />
    </Dialog>
  );
}
const starters: { key: keyof typeof questions; icon: Glyph; title: string; hint: string }[] = [
  { key: "inspect", icon: "pulse", title: "检查异常指标", hint: "分析最近 12 小时" },
  { key: "trend", icon: "chart", title: "添加趋势图", hint: "对比七天错误率" },
  { key: "report", icon: "code", title: "生成监控周报", hint: "附上代码与建议" },
];
function Welcome(p: { narrow: boolean; floating: boolean; ask: (text: string) => void; offline: boolean; disabled: boolean }) {
  return (
    <View class="items-center" style={{ gap: 12,
      paddingTop: p.floating ? 26 : Math.max(18, (windowSize().height - 550) * 0.52) }}>
      <Logo size={p.narrow ? 44 : 56} />
      <Text color="default" style={{ fontSize: p.narrow ? 23 : 29, fontWeight: "600", lineHeight: 42 }}>今天想聊点什么？</Text>
      <Text variant="body" class="text-muted-foreground">
        {p.offline ? "从一个示例开始，或切换模型自由对话" : "直接提问，或让 Agent 操作本地仪表盘"}
      </Text>
      <View style={{ width: "100%", maxWidth: 664, flexDirection: p.narrow ? "column" : "row", gap: 10, marginTop: 18 }}>
        {starters.map((s, index) => (
          <View role="button" focusable testID={"ask-" + s.key} accessibilityLabel={s.title}
            class="rounded-2xl bg-card border border-border"
            style={{ flex: p.narrow ? undefined : 1, flexDirection: p.narrow ? "row" : "column",
              alignItems: p.narrow ? "center" : "stretch", padding: p.narrow ? 12 : 17, gap: 10,
              cursor: "pointer", opacity: p.disabled ? 0.5 : 1 }}
            hoverStyle={{ backgroundColor: token("background"), borderColor: token("input") }}
            onPress={() => { if (!p.disabled) p.ask(questions[s.key]); }}>
            <View class="flex-row items-center justify-between">
              <Icon name={s.icon} color={token(index === 0 ? "primary" : index === 1 ? "chart-2" : "chart-3")} size={21} />
              {p.narrow ? null : <Icon name="arrow" color={token("muted-foreground")} size={15} />}
            </View>
            <View class="gap-1" style={p.narrow ? { flex: 1 } : { marginTop: 6 }}>
              <Text color="default" variant="body" class="font-semibold">{s.title}</Text>
              {p.narrow ? null : <Text variant="caption" class="text-muted-foreground">{s.hint}</Text>}
            </View>
            {p.narrow ? <Icon name="arrow" color={token("muted-foreground")} size={15} /> : null}
          </View>
        ))}
      </View>
    </View>
  );
}

export function Conversation(p: {
  workspace: Workspace; services: Service[]; popups: PopupLayer; floating?: boolean; inspect: (range?: Range) => void;
  ask: (text: string) => void; showModels: () => void;
}) {
  const room = p.workspace.current;
  const view = () => room().view;
  const pending = () => room().pending();
  const layout = useLayoutWidth();
  const narrow = () => !!p.floating || layout.width() < 560;
  const inset = () => narrow() ? 12 : 24;
  const hintHeight = () => p.floating ? 30 : 40;
  const submitSize = 29, padding = 8;
  const remote = () => room().service.kind === "gateway";
  const vision = () => remote() && room().preferences().vision !== "off";
  const last = () => room().last();
  const locked = () => view().busy() || view().editing() || !!view().composer().files().length;
  const fileChat = () => room().service.kind !== "gateway" && !!view().composer().files().length;
  const agent = () => room().agent() && !fileChat();
  const canAsk = () => room().agent() && !!last() && !locked() && !view().draft() &&
    !view().composer().query() && !p.floating && windowSize().height >= 680;
  const timing = () => !view().busy() && last() && room().metrics(last()!);
  function destination() {
    const service = room().service;
    if (service.kind !== "gateway") return "";
    return "对话和附件将发送到 " + new URL(service.endpoint).host + "  ·  " + service.model +
      (vision() ? "  ·  视觉 " + visionModes[room().preferences().vision] : "");
  }
  function decide(id: string, value: boolean) {
    const range = pending()?.call.args.window;
    p.workspace.decide(id, value);
    if (value && !p.floating && windowSize().width >= 880) p.inspect(range === "7d" ? "7d" : "12h");
  }
  return (
    <View class="flex-1" onLayout={layout.onLayout}
      style={{ width: "100%", maxWidth: 808, alignSelf: "center", paddingHorizontal: inset() }}>
      {room().archived() ? (
        <View class="flex-1 gap-3 pb-5">
          {view().versions().length > 1 ? <VersionPicker items={view().versions()} selectedKey={view().threadId()}
            onSelectedKeyChange={view().switchTo} /> : null}
          <ChatTimeline rows={view().rows()} labels={labels} onLoadBefore={view().loadBefore}
            toolLabel={name => toolNames[name] ?? name} renderResult={task => <Result task={task} inspect={p.inspect} />} />
          {view().draft() ? <Text color="default" variant="body">{view().draft()}</Text> : null}
          <Text testID="archived" variant="body" class="text-muted-foreground">此连接已更改或删除，原对话仅供查看。</Text>
          <Button label="选择模型" testID="models" appearance="secondary" onPress={p.showModels} />
        </View>
      ) : (
      <ChatPanel view={view()} labels={labels} minRows={1}
        composerFocusStyle={{ borderColor: dark() ? "#626262" : "#9db2d2" }}
        composerStyle={{ padding, gap: 5, borderRadius: 23, borderWidth: 0.7,
          borderColor: dark() ? "#494949" : "#dedede", backgroundColor: dark() ? "#353535" : "#ffffff",
          boxShadow: dark() ? "none" : "0px 3px 12px rgba(0,0,0,0.065)" }}
        placeholder={agent() ? "给 Agent 布置任务，/ 命令，@ 引用" : vision() ?
          "发消息、粘贴截图，或选择图片" : "给 Maomi 发消息，可以添加文本附件"}
        toolLabel={name => toolNames[name] ?? name}
        renderResult={task => <Result task={task} inspect={p.inspect} />}
        empty={<Welcome floating={!!p.floating} narrow={narrow()} ask={p.ask} disabled={locked()}
          offline={room().service.kind === "offline"} />}
        approval={pending() ? (
          <ApprovalCard request={pending()!} title={toolNames[pending()!.call.name] + "？"} onDecision={decide}>
            <Text color="default" variant="body" testID="approval-preview">
              {(pending()?.call.name === "add_trend" ?
                period(pending()?.call.args.window === "7d" ? "7d" : "12h") + " · " : "") +
                "仅修改本地草稿，不会发布。"}
            </Text>
          </ApprovalCard>
        ) : null}
        aboveInput={canAsk() ? (
          <View class="flex-row items-center gap-1">
            <Button size="small" label="最近七天呢？" testID="ask-week" appearance="subtle"
              onPress={() => p.ask(questions.week)} />
            <Button size="small" label={p.workspace.board.trend() ? "撤销修改" : "添加七天趋势图"}
              appearance="subtle" testID="ask-action"
              onPress={() => p.ask(p.workspace.board.trend() ? questions.undo : questions.trend)} />
          </View>
        ) : null}
        footerStart={
          <View class="flex-row items-center gap-1">
            <View role="button" focusable testID="mode" accessibilityLabel="切换对话和 Agent 模式"
              disabled={view().busy() || fileChat()} class="flex-row items-center justify-center"
              style={{ height: 28, gap: 5, paddingHorizontal: 7, borderRadius: 14, cursor: "pointer",
                backgroundColor: agent() ? hovered() : "transparent" }}
              hoverStyle={{ backgroundColor: hovered() }} onPress={() => room().agent.update(v => !v)}>
              <Icon name={agent() ? "agent" : "chat"} size={16} color={token(agent() ? "primary" : "foreground")} />
              <Text color={agent() ? "primary" : "default"} style={{ fontSize: 13 }}>{agent() ? "Agent" : "对话"}</Text>
            </View>
            {vision() && !narrow() ? <SmallIcon id="picture" label="选择图片" icon="picture"
              size={17} ink={token("foreground")} click={() => void view().composer().pick("image")} /> : null}
          </View>
        }
        footerEnd={
          <View class="flex-row items-center gap-1">
            <ModelPicker layer={p.popups} workspace={p.workspace} services={p.services} manage={p.showModels} narrow={narrow()} />
            {dictationPath ? <VoiceInput layer={p.popups} path={dictationPath} workspace={p.workspace} /> : null}
          </View>
        }
        renderSubmit={control => (
          <View role="button" testID="chat-send" accessibilityLabel={control.label}
            accessibilityState={{ disabled: control.disabled }} focusable={!control.disabled}
            onPress={control.press} style={{ width: submitSize, height: submitSize, borderRadius: 15, alignItems: "center",
              justifyContent: "center", cursor: control.disabled ? "default" : "pointer",
              backgroundColor: control.disabled ? (dark() ? "#545454" : "#dfdfdf") : "#2c6cc7" }}>
            <Icon name={control.busy ? "stop" : "send"} size={19} color={control.disabled ? (dark() ? "#a9a9a9" : "#888888") : "#ffffff"} />
          </View>
        )}
      />)}
      {!room().archived() ? (
      <View class="justify-center items-center" style={{ height: hintHeight() }}>
        <Text testID={timing() ? "timing" : "hint"} variant="caption" class="text-muted-foreground" style={{ numberOfLines: 1 }}>
          {timing() || (view().busy() ? (pending() ? "请确认操作，也可点击停止取消" : "生成中，可继续输入下一条消息") :
            room().service.kind === "gateway" ? destination() :
              fileChat() ? "本轮将以对话模式读取文本附件" :
              agent() ? "Agent 使用本地监控样本，修改前需要确认" :
                room().service.kind === "apple" ? "Apple 本机模型  ·  对话和附件仅在本机处理" : "离线演示  ·  当前使用固定回复")}
        </Text>
      </View>) : null}
      <PopupHost layer={p.popups} inset={inset() + padding + 1 + submitSize + 4}
        bottom={hintHeight() + padding + 1 + submitSize + 8} microphone={!!dictationPath} />
      {room().preview() ? <PhotoPreview file={room().preview()!} close={() => room().preview.set(undefined)} /> : null}
    </View>
  );
}
