import { computed, effect, lifecycle, signal, Text, token, untracked, View } from "nsh";
import { Button, defineStyledComponent, TextField, typography, useI18n, usePageActive, useTheme, useWindowInfo,
  type TailwindProps } from "maomi-ui";
import { DesktopGauge } from "./actions";
import { useDesktopConnection, type DesktopSource, type DesktopConnectionOptions } from "./channel";

export interface DesktopConnectionPanelProps extends TailwindProps, DesktopConnectionOptions {
  /** Use a stable object. A new source starts a new, isolated conversation. */
  source: DesktopSource;
  visible?: boolean;
  testID?: string;
}

const row = { flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: 8 } as const;

function Session(props: { options: DesktopConnectionPanelProps; source: DesktopSource }) {
  const { options, source } = props;
  const channel = useDesktopConnection(source, options);
  const i18n = useI18n();
  const theme = useTheme();
  const page = usePageActive();
  const win = useWindowInfo();
  const t = (zh: string, en: string) => i18n.locale().startsWith("zh") ? zh : en;
  const ink = () => ({ ...typography.body, color: theme.tokens.text });
  const muted = () => ({ ...typography.caption, color: theme.tokens.textSecondary });
  const id = (suffix: string) => options.testID ? options.testID + "-" + suffix : undefined;
  const draft = signal("");
  const full = signal(false);
  const failures = computed(() => channel.messages().filter(entry => entry.status === "failed").length);
  const online = () => channel.phase() === "online";
  const pending = () => channel.phase() === "connecting";
  const connection = () => pending() ? t("正在连接", "Connecting") : online() ? t("在线", "Connected")
    : channel.phase() === "lost" ? t("连接中断", "Connection lost") : t("未连接", "Offline");
  const quality = () => ({
    normal: t("正常", "Normal"), alert: t("延迟告警", "High latency"), unknown: t("暂无读数", "No reading"),
    stale: t("数据过期", "Stale"), offline: t("无实时数据", "No live data"),
  })[channel.quality()];
  const latency = () => channel.quality() === "stale" ? null : channel.sample()?.latencyMs ?? null;
  const sourceType = () => source.kind === "simulation" ? t("模拟", "Simulated")
    : source.kind === "local" ? t("本机实测", "Local measurement") : t("服务实测", "Live service");
  let resume = false;
  effect(() => {
    const state = win.state;
    const visible = options.visible !== false && page() && lifecycle() !== "background" &&
      (!state || state.visible && !state.minimized);
    untracked(() => {
      if (!visible && (online() || pending())) { resume = true; channel.disconnect(); }
      else if (visible && resume) { resume = false; void channel.connect(); }
    });
  });
  function send() {
    if (!online() || !draft().trim()) return;
    const sent = channel.send(draft());
    full.set(!sent);
    if (sent) draft.set("");
  }
  return (
    <View testID={options.testID} class={options.class} classList={options.classList}
      style={{ gap: 14, padding: theme.metrics.panel, borderRadius: 12, backgroundColor: theme.tokens.base,
        borderWidth: 1, borderColor: theme.tokens.border }}>
      <View style={row}>
        <Text testID={id("source")} style={{ ...ink(), fontWeight: "600", flexGrow: 1 }}>{sourceType() + "  ·  " + source.name}</Text>
        <Button testID={id("connect")} appearance={online() ? "secondary" : "primary"}
          label={online() ? t("断开", "Disconnect") : pending() ? t("取消连接", "Cancel")
            : channel.phase() === "lost" ? t("重新连接", "Reconnect") : t("连接", "Connect")}
          onPress={() => { if (online() || pending()) channel.disconnect(); else void channel.connect(); }} />
        <Button testID={id("refresh")} appearance="secondary" label={t("刷新", "Refresh")} disabled={!online()}
          onPress={() => void channel.refresh()} />
      </View>
      <View style={{ ...row, gap: 16, borderRadius: 9, paddingHorizontal: 14, paddingVertical: 10, backgroundColor: token("muted") }}>
        <DesktopGauge testID={id("gauge")} variant="signal" label={t("往返时间", "Round trip")}
          value={latency() === null ? null : 1 / (1 + latency()! / (options.alertMs || 250))}
          format={() => Math.round(latency() ?? 0) + " ms"} />
        <View style={{ flex: 1, minWidth: 138, gap: 4 }}>
          <Text testID={id("state")} accessibilityLiveRegion="polite" style={{ ...ink(), fontWeight: "600",
            color: ["alert", "stale"].includes(channel.quality()) || channel.phase() === "lost" ? token("destructive") : theme.tokens.text }}>
            {connection() + "  ·  " + quality()}
          </Text>
          <Text testID={id("detail")} style={muted()}>{(channel.sample()?.detail ?? source.name)
            + "  ·  " + t("告警阈值 ", "Alert ≥ ") + (options.alertMs || 250) + " ms"}</Text>
        </View>
      </View>
      <View style={row}>
        <Text style={{ ...ink(), fontWeight: "600", flexGrow: 1 }}>{t("会话", "Messages") + "  ·  " + channel.messages().length}</Text>
        <Text testID={id("sent-count")} accessibilityLiveRegion="polite" style={muted()}>
          {t("已送达 ", "Delivered ") + channel.sentCount()}
        </Text>
        <Text testID={id("received-count")} accessibilityLiveRegion="polite" style={muted()}>
          {t("收到 ", "Received ") + channel.receivedCount()}
        </Text>
        <Text testID={id("retry-count")} accessibilityLiveRegion="polite" style={{ ...muted(), color: token("destructive") }}>
          {failures() ? t("待重试 ", "To retry ") + failures() : ""}
        </Text>
        <Text testID={id("typing")} style={muted()}>{latency() !== null && channel.sample()?.typing
          ? t("对方正在输入…", "Peer is typing…") : t("仅在确认后标记已送达", "Delivery requires acknowledgement")}</Text>
      </View>
      <View style={row}>
        <View style={{ flex: 1, minWidth: 156 }}>
          <TextField testID={id("draft")} value={draft()} maxLength={500} onChange={draft.set} onSubmit={send}
            placeholder={t("写一条消息，回车发送", "Write a message and press Return")} accessibilityLabel={t("消息", "Message")} />
        </View>
        <Button label={t("发送", "Send")} testID={id("send")} disabled={!online() || !draft().trim()} onPress={send} />
      </View>
      <If when={full()}><Text role="alert" style={ink()}>{t("待处理消息已满，请先重试或清除。", "Retry or clear pending messages first.")}</Text></If>
      <Each of={[...channel.messages()].reverse()}>{(entry, index) => {
        const status = () => entry().status;
        return (
          <View style={{ ...row, paddingVertical: 8, borderTopWidth: 1, borderColor: theme.tokens.border }}>
            <Text testID={id("message-" + index())} style={{ ...ink(), flex: 1, minWidth: 120 }}>{entry().text}</Text>
            <Text testID={id("delivery-" + index())}
              style={{ ...muted(), color: status() === "failed" ? token("destructive") : theme.tokens.textSecondary }}>
              {status() === "failed" ? t("发送失败", "Failed") : status() === "sending" ? t("发送中", "Sending")
                : status() === "sent" ? t("已送达", "Delivered") : t("收到", "Received")}
            </Text>
            <If when={status() === "failed"}>
              <Button testID={id("retry-" + index())} size="small" disabled={!online()} label={t("重发", "Retry")}
                onPress={() => { full.set(false); channel.retry(entry().id); }} />
              <Button testID={id("dismiss-" + index())} size="small" variant="text" label={t("清除", "Dismiss")}
                onPress={() => { full.set(false); channel.dismiss(entry().id); }} />
            </If>
          </View>
        );
      }}</Each>
    </View>
  );
}

export const DesktopConnectionPanel = /* @__PURE__ */ defineStyledComponent<DesktopConnectionPanelProps>(
  "designs.desktop.ConnectionPanel", [], props => (
    <Each of={[props.source]}>{value => <Session source={value()} options={props} />}</Each>
  ));
