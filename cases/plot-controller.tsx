import { cleanup, effect, signal, Text, token, View } from "nsh";
import { Button, Slider, Toggle, typography, useI18n } from "maomi-ui";
import { PlotMetric } from "maomi-ui-plot";
import {
  confirmDeviceRequest, resolveDeviceRequest, startDeviceRequest,
  type DeviceOutcome, type DevicePhase, type DeviceRequest,
} from "./plot-device";

const row = { flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: 8 } as const;
const messages: Record<DevicePhase, [string, string]> = {
  idle: ["仿真就绪", "Simulator ready"],
  confirmation: ["待操作员确认", "Operator confirmation required"],
  pending: ["已发送，等待设备回读", "Sent, awaiting readback"],
  accepted: ["设备确认，回读一致", "Confirmed and verified"],
  rejected: ["设备拒绝，保留原设定", "Rejected. Previous setting retained."],
  timeout: ["回执超时，设定未核实", "Timed out. Setting unverified."],
  mismatch: ["回读不一致，检查设备设定", "Readback differs. Check the setting."],
  offline: ["连接中断，原请求已失效", "Disconnected. Previous request invalidated."],
  cancelled: ["已取消，未发送", "Cancelled before sending"],
  denied: ["缺少模拟操作权限", "Simulator permission denied"],
};

export function PlotController(props: {
  visible: boolean; online: boolean; measurement: number; onReadback(value: number): void;
}) {
  const i18n = useI18n();
  const t = (zh: string, en: string) => i18n.locale().startsWith("zh") ? zh : en;
  const request = signal<DeviceRequest>({ id: 0, phase: "idle", readback: 46, target: 54, deadline: 0 });
  const draft = signal(54);
  const outcome = signal<DeviceOutcome>("accepted");
  const permission = signal(true);
  const confirming = () => request().phase === "confirmation";
  const waiting = () => request().phase === "pending";
  const locked = () => confirming() || waiting();
  const warning = () => ["mismatch", "rejected", "timeout", "denied", "offline"].includes(request().phase);
  const text = () => t(...messages[request().phase]);
  let reply: number | undefined;
  let timeout: number | undefined;
  function stop() {
    if (reply !== undefined) clearTimeout(reply);
    if (timeout !== undefined) clearTimeout(timeout);
    reply = timeout = undefined;
  }
  cleanup(stop);
  effect(() => {
    if ((!props.online || !permission()) && locked()) {
      stop();
      request.update(r => ({ ...r, phase: props.online ? "denied" : "offline" }));
    }
  });
  function send() {
    if (!confirming()) return;
    const sent = confirmDeviceRequest(request(), props.online, permission(), Date.now());
    request.set(sent);
    if (sent.phase !== "pending") return;
    const scenario = outcome();
    function receive(value?: number | "reject") {
      const next = resolveDeviceRequest(request(), sent.id, Date.now(), value);
      if (request() === next) return;
      stop();
      request.set(next);
      if (next.phase === "accepted" || next.phase === "mismatch") props.onReadback(next.readback);
    }
    timeout = setTimeout(() => receive(), Math.max(1, sent.deadline - Date.now() + 2));
    if (scenario !== "timeout") reply = setTimeout(() => {
      const reported = sent.target + (scenario === "mismatch" ? sent.target >= 58 ? -3 : 3 : 0);
      receive(scenario === "rejected" ? "reject" : reported);
    }, 520);
  }
  return (
    <View testID="plot-control" style={{ gap: 10, flexDirection: "column", alignItems: "stretch", display: props.visible ? "flex" : "none", padding: 14, borderRadius: 10,
      borderWidth: 1, borderColor: warning() ? token("destructive") : token("border"), backgroundColor: token("card") }}>
      <View style={row}>
        <Text style={{ ...typography.subtitle, color: token("foreground"), fontWeight: "600" }}>
          {t("接收基准 · 本地模拟器", "Inbound baseline · local simulator")}
        </Text>
        <Toggle testID="plot-permission" size="small" label={t("允许模拟操作", "Allow requests")} pressed={permission()}
          onPressedChange={permission.set} />
        <Text style={{ ...typography.body, color: token("muted-foreground") }}>
          {t("实时实测与历史视窗独立，修改基准不会改写历史。", "Live measurement is independent of the historical viewport.")}
        </Text>
      </View>
      <View style={{ ...row, alignItems: "stretch" }}>
        <PlotMetric testID="plot-measured" label={t("最新采样 · MB/s", "Latest sample · MB/s")}
          value={props.online ? props.measurement.toFixed(2) : "—"} />
        <PlotMetric testID="plot-target" label={t("目标基准 · MB/s", "Target · MB/s")} value={String(draft())} />
        <PlotMetric testID="plot-readback" label={t("最近回读 · MB/s", "Last readback · MB/s")}
          value={String(request().readback)} alert={request().phase === "mismatch"} />
        <PlotMetric label={t("请求编号", "Request")} value={"#" + request().id} />
      </View>
      <View style={row}>
        <View style={{ flexGrow: 1, minWidth: 138 }}>
          <Slider testID="plot-target-slider" accessibilityLabel={t("调整基准值", "Set baseline")} disabled={locked()}
            value={draft()} min={36} max={60} step={1} onChange={n => { if (typeof n === "number") draft.set(n); }} />
        </View>
        {[40, 46, 54, 60].map(n => <Toggle testID={"plot-target-" + n} size="small" label={n + " MB/s"}
          disabled={locked()} pressed={draft() === n} onPressedChange={() => draft.set(n)} />)}
      </View>
      <View style={row}>
        <Text style={{ ...typography.body, color: token("muted-foreground") }}>{t("模拟结果", "Simulate")}</Text>
        {(["accepted", "rejected", "timeout", "mismatch"] as const).map((value, i) => <Toggle size="small"
          label={t(["正常", "拒绝", "超时", "回读偏差"][i], ["Accepted", "Reject", "Timeout", "Mismatch"][i])}
          testID={"plot-outcome-" + value} pressed={outcome() === value} disabled={locked()}
          onPressedChange={() => outcome.set(value)} />)}
        <Button testID="plot-submit" size="small" label={t("请求变更", "Request change")} disabled={!props.online || locked()}
          onPress={() => request.set(startDeviceRequest(request(), draft(), props.online, permission()))} />
      </View>
      <View style={row}>
        <Text testID={"plot-response-" + request().phase} accessibilityLiveRegion="polite"
          style={{ ...typography.body, color: warning() ? token("destructive") : token("foreground") }}>
          {text() + (request().id ? " · #" + request().id + " → " + request().target + " MB/s" : "")}
        </Text>
        {confirming() ? <>
          <Button testID="plot-confirm" size="small" label={t("确认发送", "Confirm")} onPress={send} />
          <Button testID="plot-cancel" size="small" appearance="secondary" label={t("取消", "Cancel")}
            onPress={() => request.update(r => ({ ...r, phase: "cancelled" }))} />
        </> : null}
      </View>
    </View>
  );
}
