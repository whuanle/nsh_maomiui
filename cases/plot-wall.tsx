import { batch, computed, effect, lifecycle, Scroll, signal, Text, token, View, type JSX } from "nsh";
import { Button, Progress, Toggle, typography, useI18n, useLayoutWidth, usePageActive, useTheme, useWindowInfo } from "maomi-ui";
import { createSampleBuffer, GaugePlot, PlotMetric, SignalPlot } from "maomi-ui-plot";

const row = { flexDirection: "row", alignItems: "center", gap: 8, flexWrap: "wrap" } as const;
const clock = (time: number) => new Date(time).toISOString().slice(11, 19);
const label = (id: number) => "GW-0" + (id + 1);
const devices = Array.from({ length: 8 }, (_, i) => i);
type Event = { id: number; time: number; kind: "start" | "alarm" | "ack"; value: number };

/** A local simulation clock deliberately stops with the panel. The monitor has independent acquisition. */
export function PlotWall(props: { footer?: (name: string) => JSX.Element } = {}) {
  const theme = useTheme();
  const locale = useI18n();
  const t = (zh: string, en: string) => locale.locale().startsWith("zh") ? zh : en;
  const pageActive = usePageActive();
  const viewport = useWindowInfo();
  const layout = useLayoutWidth();
  const selected = signal(0);
  const paused = signal(false);
  const compact = signal<boolean | undefined>(undefined);
  const dense = () => compact() ?? viewport.size.height < 780;
  const stacked = () => layout.width() < 690;
  const chartHeight = () => dense() ? 148 : Math.max(176, Math.min(490, viewport.size.height - (layout.width() >= 1350 ? 545 : 645)));
  const card = () => ({ padding: dense() ? 10 : theme.metrics.panel, gap: 8, borderWidth: 1,
    borderColor: theme.tokens.border, backgroundColor: theme.tokens.base, borderRadius: 10 });
  const heading = () => ({ ...typography.subtitle, fontWeight: "600" as const, color: theme.tokens.text });
  const note = () => ({ ...typography.body, color: theme.tokens.textSecondary });
  const streams = devices.map(() => ({
    rx: createSampleBuffer({ capacity: 120, upper: 85 }), tx: createSampleBuffer({ capacity: 120 }),
  }));
  const tick = signal(Math.floor(Date.now() / 500) * 500);
  const pending = signal<Event[]>([]);
  const history = signal<Event[]>([]);
  function push(time: number, spike?: number) {
    for (const id of devices) {
      const t = time / 1000;
      streams[id].rx.push(time, spike === id ? 112 : 38 + 3 * id + 12 * Math.sin(t + id) + 7 * Math.cos(t * .6 + id));
      streams[id].tx.push(time, -20 - id - 7 * Math.sin(t * 1.6 - id) - 6 * Math.cos(t * .4));
    }
  }
  for (let i = 119; i >= 0; i--) push(tick() - 500 * i);
  history.set(devices.map(id => ({ id, kind: "start", time: tick(), value: streams[id].rx.latest!.value })));
  function log(event: Event) {
    history.update(items => [event, ...items].slice(0, 24));
    pending.update(items => {
      const others = items.filter(item => item.id !== event.id);
      return event.kind === "alarm" ? [event, ...others] : others;
    });
  }
  function advance(spike?: number) {
    const time = tick() + 500;
    push(time, spike);
    batch(() => {
      tick.set(time);
      if (spike != null) log({ id: spike, time, value: streams[spike].rx.latest!.value, kind: "alarm" });
    });
  }
  const running = computed(() => !paused() && pageActive() && lifecycle() !== "background" && !viewport.state?.minimized);
  effect(() => {
    if (!running()) return;
    const timer = setInterval(() => advance(), 500);
    return () => clearInterval(timer);
  });
  const current = computed(() => {
    const time = tick(), range = { from: time - 30000, to: time };
    const channel = streams[selected()];
    return { range, peak: channel.rx.summary(range).max!, rx: channel.rx.sample(100, range), tx: channel.tx.sample(100, range) };
  });
  const readings = computed(() => {
    tick();
    return streams.map(item => item.rx.latest!.value);
  });
  const total = () => readings().reduce((sum, v) => sum + v, 0);
  const waiting = (id: number) => pending().find(item => item.id === id);
  const eventText = (entry: Event) => entry.kind === "alarm" ? t("越限", "Alarm")
    : entry.kind === "ack" ? t("已确认", "Acknowledged") : t("上线", "Connected");
  const grid = () => ({ flexDirection: stacked() ? "column" as const : "row" as const, gap: 10 });
  const pair = { ...row, alignItems: "stretch", flexGrow: 1, flexBasis: 340 } as const;
  const grow = (flex: number) => stacked() ? {} : { flex };
  return <View testID="plot-wall" onLayout={layout.onLayout} style={{ gap: dense() ? 8 : 12 }}>
    <View style={row}>
      <Text style={heading()}>{t("园区网关", "Site gateways")}</Text>
      <Text testID="plot-wall-clock" style={{ ...note(), flexGrow: 1 }}>
        {(paused() ? t("已暂停", "Paused") : t("模拟时钟", "Simulation clock")) + " · " + clock(tick()) + " UTC"}
      </Text>
      <Toggle testID="plot-wall-compact" label={t("紧凑布局", "Compact")} size="small" pressed={dense()} onPressedChange={compact.set} />
      <Button testID="plot-wall-pause" size="small" appearance="secondary" label={paused() ? t("继续模拟", "Resume") : t("暂停模拟", "Pause")}
        onPress={() => paused.update(value => !value)} />
      <Button testID="plot-wall-spike" size="small" label={t("注入尖峰", "Inject spike")} disabled={paused()}
        onPress={() => advance(selected())} />
      <Button testID="plot-wall-ack" size="small" label={t("确认告警", "Acknowledge")} disabled={!waiting(selected())}
        onPress={() => {
          const item = waiting(selected());
          if (item) log({ ...item, kind: "ack", time: tick() });
        }} />
    </View>
    {/* @demo */}
    <View style={{ ...row, alignItems: "stretch" }}>
      <View style={pair}>
        <PlotMetric label={t("在线网关", "Online gateways")} value="8 / 8" detail={t("本地模拟 · 每路 2 Hz", "Local simulation · 2 Hz")} />
        <PlotMetric label={t("总接收量 · MB/s", "Total inbound · MB/s")} value={total().toFixed(1)}
          detail={t("全部网关", "All gateways")} />
      </View>
      <View style={pair}>
        <PlotMetric testID="plot-wall-peak" label={t("30 秒峰值 · MB/s", "30 s peak · MB/s")} value={current().peak.toFixed(1)}
          detail={label(selected())} alert={current().peak > 85} />
        <PlotMetric testID="plot-wall-alerts" label={t("待确认网关", "Unacknowledged")} value={String(pending().length)}
          detail={pending().map(item => label(item.id)).join(" · ") || t("无待处理告警", "No pending alarms")} alert={pending().length > 0} />
      </View>
    </View>
    {props.footer?.("WallMetrics")}
    <View style={grid()}>
      <View style={{ ...card(), ...grow(2.6) }}>
        {/* @demo */}
        <View style={row}>
          <Text testID="plot-wall-selected" style={heading()}>{label(selected()) + t(" · 双向流量", " · Traffic")}</Text>
          <Text style={{ ...note(), color: token("chart-1") }}>{t("↑ 接收", "↑ In")}</Text>
          <Text style={{ ...note(), color: token("chart-2") }}>{t("↓ 发送", "↓ Out")}</Text>
          <Text style={note()}>MB/s</Text>
        </View>
        <SignalPlot testID="plot-wall-wave" height={chartHeight()} domain={[-120, 120]} limits={[12, 85]}
          range={current().range} data={current().rx} secondary={current().tx}
          alarmTimes={current().rx.filter(point => point.value > 85).map(point => point.time)}
          summary={label(selected()) + t(" 近期收发流量，接收上限 85 MB/s", " Inbound and outbound, upper limit 85 MB/s")}
          formatTime={clock} formatValue={n => n.toFixed(1) + " MB/s"} />
        {props.footer?.("WallSignal")}
      </View>
      <View style={{ ...card(), ...grow(1) }}>
        {/* @demo */}
        <Text style={heading()}>{t("实时接收 · 上限 85", "Inbound · limit 85")}</Text>
        <GaugePlot testID="plot-wall-gauge" height={chartHeight() - 24} min={0} max={120} target={85}
          value={readings()[selected()]} summary={label(selected()) + t(" 当前接收流量", " Inbound")}
          format={v => v.toFixed(1) + " MB/s"} bands={[{ from: 0, to: 85, color: token("chart-2") },
            { from: 85, to: 120, color: token("destructive") }]} />
        {props.footer?.("WallGauge")}
      </View>
    </View>
    <View style={grid()}>
      <View style={{ ...card(), ...grow(1.45) }}>
        {/* @demo */}
        <Text style={heading()}>{t("切换网关 · 接收量 MB/s", "Select gateway · Inbound MB/s")}</Text>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: dense() ? 6 : 10 }}>
          {devices.map(id => <View style={{ flexBasis: layout.width() >= 1350 ? "22%" : "46%", flexGrow: 1, gap: 4 }}>
            <View style={row}>
              <Toggle testID={"plot-wall-device-" + id} size="small" label={label(id)} pressed={selected() === id}
                onPressedChange={() => selected.set(id)} />
              <Text style={{ ...note(), color: waiting(id) ? theme.tokens.danger : theme.tokens.textSecondary }}>
                {(waiting(id) ? "! " : "") + readings()[id].toFixed(1)}
              </Text>
            </View>
            <Progress size="small" value={readings()[id]} max={120} />
          </View>)}
        </View>
        {props.footer?.("Gateways")}
      </View>
      <View style={{ ...card(), ...grow(1) }}>
        {/* @demo */}
        <Text style={heading()}>{t("事件记录 · UTC", "Event log · UTC")}</Text>
        <Scroll testID="plot-wall-events" style={{ height: layout.width() >= 1350 ? 96 : dense() ? 150 : 180 }}
          contentStyle={{ gap: 8 }}>
          {history().map((entry, i) => <View style={row}>
            <Text style={note()}>{clock(entry.time)}</Text>
            <Text style={{ ...note(), fontWeight: "600", color: theme.tokens.text }}>{label(entry.id)}</Text>
            <Text testID={"plot-wall-event-" + i} style={{ ...note(), color: entry.kind === "alarm" ? theme.tokens.danger : theme.tokens.textSecondary }}>
              {eventText(entry) + " · " + entry.value.toFixed(1) + " MB/s"}
            </Text>
          </View>)}
        </Scroll>
        {props.footer?.("Events")}
      </View>
    </View>
  </View>;
}
