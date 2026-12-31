import { batch, cleanup, computed, signal, Text, token, View } from "nsh";
import { Button, DataTable, Progress, Select, Toggle, typography, useI18n, useLayoutWidth, useTheme } from "maomi-ui";
import {
  PlotMetric, PlotNavigator, SignalPlot, TrendPlot, createPlotRefresh, createSampleBuffer, groupSummary,
  movingAverage, plotViewport, quantile, relativeChange, summarize, type PlotRange, type PlotSample,
} from "maomi-ui-plot";

const row = { flexDirection: "row", alignItems: "center", gap: 8, flexWrap: "wrap" } as const;
function usePanel() {
  const i18n = useI18n();
  const theme = useTheme();
  return {
    copy: (zh: string, en: string) => i18n.locale().startsWith("zh") ? zh : en,
    number: (n: number) => i18n.formatNumber(n),
    card: () => ({ padding: theme.metrics.panel, gap: 10, borderWidth: 1, borderColor: theme.tokens.border,
      backgroundColor: theme.tokens.base, borderRadius: 10 }),
    title: () => ({ ...typography.subtitle, fontWeight: "600" as const, color: theme.tokens.text }),
    note: () => ({ ...typography.body, color: theme.tokens.textSecondary }),
  };
}

const regions = [["华东", "East"], ["华南", "South"], ["华北", "North"]];
const volume = [46, 62, 71, 58, 83, 43, 62, 72, 89, 56, 92, 115, 90, 63];
const sales = volume.flatMap((units, day) => regions.map((_, region) => ({
  week: Math.floor(day / 7), date: "06/" + String(day + 1).padStart(2, "0"),
  region, units: units + (day * 17 + region * 23) % 35, price: [32, 26, 45][region],
})));
const revenue = (item: typeof sales[number]) => item.units * item.price;

function Business() {
  const { copy, number, card, title, note } = usePanel();
  const layout = useLayoutWidth();
  const week = signal(1);
  const region = signal(-1);
  const selected = signal<string | undefined>(undefined);
  const name = (id: number) => id < 0 ? copy("全部区域", "All regions") : copy(regions[id][0], regions[id][1]);
  const period = (index: number) => index ? "06/08 – 06/14" : "06/01 – 06/07";
  const filter = (week: number) => sales.filter(item => item.week === week && (region() < 0 || item.region === region()));
  const rows = computed(() => filter(week()));
  const trend = computed(() => {
    const data = [...groupSummary(rows(), item => item.date, revenue)];
    const average = movingAverage(data.map(([, item]) => item.sum), 3);
    return data.map(([date, entry], i) => ({ key: date, label: date, value: entry.sum, comparison: average[i]! }));
  });
  const ranking = computed(() => [...groupSummary(rows(), item => item.region, revenue)]
    .sort((a, b) => b[1].sum - a[1].sum));
  const total = computed(() => summarize(trend().map(point => point.value)));
  const delta = computed(() => {
    const previous = filter(week() - 1);
    const change = relativeChange(total().sum, summarize(previous.map(revenue)).sum);
    return change == null ? copy("无上周数据", "No preceding week")
      : copy("周环比 ", "vs. prior week ") + (change > 0 ? "+" : "") + (change * 100).toFixed(1) + "%";
  });
  const details = computed(() => rows().filter(item => !selected() || item.date === selected()).map(item =>
    [item.date, name(item.region), number(item.units), number(item.price), number(revenue(item))]));
  return (
    <View testID="plot-business" onLayout={layout.onLayout} style={{ gap: 12 }}>
      <View style={row}>
        {[0, 1].map(index => <Toggle size="small" testID={"plot-week-" + index} label={period(index)}
          pressed={week() === index} onPressedChange={() => batch(() => { week.set(index); selected.set(undefined); })} />)}
        <View style={{ width: 6 }} />
        {[-1, 0, 1, 2].map(id => <Toggle size="small" testID={"plot-region-" + id} label={name(id)}
          pressed={region() === id} onPressedChange={() => batch(() => { region.set(id); selected.set(undefined); })} />)}
      </View>
      <View style={{ ...row, alignItems: "stretch" }}>
        <PlotMetric testID="plot-revenue" label={copy("销售额 · 元", "Revenue · CNY")} value={number(total().sum)} detail={delta()} />
        <PlotMetric label={copy("销量 · 件", "Units sold")} value={number(summarize(rows().map(r => r.units)).sum)}
          detail={name(region())} />
        <PlotMetric label={copy("单日峰值 · 元", "Daily peak · CNY")} value={number(total().max!)}
          detail={trend().find(r => r.value === total().max)?.label} />
        <PlotMetric label={copy("单日中位数 · 元", "Median day · CNY")}
          value={number(quantile(trend().map(point => point.value), 0.5)!)} detail={period(week())} />
      </View>
      <View style={{ flexDirection: layout.width() >= 770 ? "row" : "column", gap: 12 }}>
        <View style={{ ...card(), ...(layout.width() >= 770 ? { flex: 1 } : {}) }}>
          <View style={row}>
            <Text style={title()}>{copy("销售趋势", "Sales trend")}</Text>
            <Text style={{ ...note(), color: token("chart-1") }}>{copy("■ 销售额", "■ Revenue")}</Text>
            <Text style={{ ...note(), color: token("chart-2") }}>{copy("━ 三日均线", "━ 3-day average")}</Text>
          </View>
          <TrendPlot testID="plot-trend" data={trend()} selected={selected()} onSelect={selected.set}
            summary={copy("按日销售额，点击柱形筛选明细", "Daily revenue, select a bar to filter details")}
            describe={point => point.label + " · ¥" + number(point.value) + " / " + number(Math.round(point.comparison!))} />
        </View>
        <View style={{ ...card(), width: layout.width() >= 770 ? 242 : undefined }}>
          <Text style={title()}>{copy("区域销售排名", "Regional sales")}</Text>
          {ranking().map(([id, entry], index) => (
            <View style={{ gap: 5, marginTop: 10 }}>
              <View style={row}>
                <Text style={note()}>{"0" + (index + 1)}</Text>
                <Text style={{ ...title(), flex: 1 }}>{name(id)}</Text>
                <Text style={title()}>{"¥" + number(entry.sum)}</Text>
              </View>
              <Progress size="small" value={entry.sum} max={ranking()[0][1].sum} />
            </View>
          ))}
        </View>
      </View>
      <View style={card()}>
        <View style={row}>
          <Text testID="plot-count" style={title()}>{copy("销售明细", "Sales details") + " · " + details().length}</Text>
          <Select testID="plot-date" accessibilityLabel={copy("选择日期", "Select day")} value={selected() ?? "all"}
            items={[{ value: "all", title: copy("全部日期", "All days") }, ...trend().map(p => ({ value: p.key, title: p.label }))]}
            onChange={value => selected.set(value && value !== "all" ? value : undefined)} />
          <Button testID="plot-clear" label={copy("清除选区", "Clear selection")} size="small" disabled={!selected()}
            appearance="secondary" onPress={() => selected.set(undefined)} />
          <Text style={note()}>{copy("点击柱形或选择日期查看当日明细", "Select a bar or a date to inspect a day")}</Text>
        </View>
        <DataTable testID="plot-table" accessibilityLabel={copy("销售明细", "Sales details")} rows={details()} size="small"
          style={{ height: 160 }} columns={[
            { key: "date", title: copy("日期", "Day"), width: 98, grow: 1 },
            { key: "region", title: copy("区域", "Region"), width: 98, grow: 1 },
            { key: "units", title: copy("销量", "Units"), width: 84, grow: 1, align: "end" },
            { key: "price", title: copy("单价", "Price"), width: 90, grow: 1, align: "end" },
            { key: "revenue", title: copy("销售额", "Revenue"), width: 112, grow: 1, align: "end" },
          ]} />
      </View>
    </View>
  );
}

const clock = (time: number) => new Date(time).toISOString().slice(11, 23);

function Monitor() {
  const { copy, card, title, note, number } = usePanel();
  const theme = useTheme();
  const layout = useLayoutWidth();
  const rate = signal(200);
  const span = signal(10000);
  const online = signal(true);
  const mode = signal<"live" | "paused" | "replay">("live");
  const alarm = signal<PlotSample | undefined>(undefined);
  const capacity = 120000;
  const rx = createSampleBuffer({ capacity, lower: 12, upper: 85, onAlarm: alarm.set });
  const tx = createSampleBuffer({ capacity });
  const acquisition = (time: number, spike = false, breakBefore = false) => {
    const t = time / 1000;
    rx.push(time, spike ? 112 : 46 + 16 * Math.sin(t * 4) + 12 * Math.cos(t * 7) + 4 * Math.sin(t * 80), breakBefore);
    tx.push(time, -30 + 9 * Math.sin(t * 3) + 6 * Math.cos(t * 8), breakBefore);
  };
  const started = Date.now();
  for (let n = started - 30000; n <= started; n += 5) acquisition(n);
  const bounds = signal(rx.range!);
  const viewport = signal(plotViewport(bounds(), span()));
  const status = signal(rx.stats);
  const stale = signal(false);
  const primary = signal<PlotSample[]>([]);
  const secondary = signal<PlotSample[]>([]);
  const peak = signal(0);
  const gaps = computed(() => primary().filter(point => point.breakBefore).length);
  const draw = (view: PlotRange) => {
    const budget = Math.max(64, Math.min(700, Math.round(layout.width())));
    batch(() => {
      viewport.set(view);
      primary.set(rx.sample(budget, view));
      secondary.set(tx.sample(budget, view));
      peak.set(rx.summary(view).max ?? 0);
    });
  };
  draw(viewport());
  const seek = (view: PlotRange) => {
    mode.set("paused");
    draw(view);
  };
  const follow = () => {
    mode.set("live");
    draw(plotViewport(rx.range!, span()));
  };
  let previous = started;
  let dropped = 0;
  const skipped = signal(0);
  let lastDraw = started;
  const refresh = createPlotRefresh(() => {
    lastDraw = Date.now();
    const range = rx.range!;
    bounds.set(range);
    status.set(rx.stats);
    skipped.set(dropped);
    if (mode() === "live") draw(plotViewport(range, span()));
  });
  let replayAt = started;
  // Acquisition is batched, capped after a stall and never blocked by a frozen viewport.
  const timer = setInterval(() => {
    const now = Date.now();
    if (online()) {
      const step = 1000 / rate();
      const pending = Math.floor((now - previous) / step);
      if (pending > 500) { dropped += pending - 500; previous += (pending - 500) * step; }
      for (let i = 0; i < Math.min(500, pending); i++) acquisition(previous += step, false, i === 0 && pending > 500);
      if (pending > 0 && now - lastDraw >= 100) refresh.request();
    }
    stale.set(rx.stale(now, 1000));
    if (mode() === "replay" && now - replayAt >= 125) {
      const end = viewport().to + 2 * (now - replayAt);
      if (end >= rx.range!.to) follow();
      else draw(plotViewport(rx.range!, span(), end));
      replayAt = now;
    }
  }, 50);
  cleanup(() => { clearInterval(timer); refresh.dispose(); });
  const outage = () => {
    if (online()) online.set(false);
    else {
      // Never fabricate samples over an outage.
      previous = Math.max(Date.now(), rx.range!.to + 1);
      acquisition(previous, false, true);
      online.set(true);
      refresh.request();
    }
  };
  const event = alarm;
  const expired = () => viewport().from < bounds().from;
  const zoom = (ms: number) => {
    span.set(ms);
    draw(plotViewport(bounds(), ms, mode() === "live" ? bounds().to : viewport().to));
  };
  return (
    <View testID="plot-monitor" onLayout={layout.onLayout} style={{ gap: 12 }}>
      <View style={row}>
        <Text style={note()}>{copy("本地模拟器 · 每路", "Local simulator · per channel")}</Text>
        {[20, 200, 2000].map(hz => <Toggle testID={"plot-rate-" + hz} size="small" label={hz + " Hz"}
          pressed={rate() === hz} onPressedChange={() => rate.set(hz)} />)}
        <Button size="small" testID="plot-spike" label={copy("注入尖峰", "Inject spike")} disabled={!online()}
          onPress={() => {
            previous = Math.max(Date.now(), rx.range!.to + 1);
            acquisition(previous, true);
            refresh.request();
          }} />
        <Button size="small" testID="plot-late" label={copy("注入乱序", "Late packet")} disabled={!online()}
          appearance="secondary" onPress={() => { rx.push(rx.range!.to - 100, 20); refresh.request(); }} />
        <Button size="small" testID="plot-outage" label={online() ? copy("模拟断线", "Disconnect") : copy("重新连接", "Reconnect")}
          appearance="secondary" onPress={outage} />
      </View>
      <View style={{ ...row, alignItems: "stretch" }}>
        <PlotMetric testID="plot-connection" label={copy("设备状态", "Connection")} alert={!online() || stale()}
          value={online() ? copy("在线", "Online") : copy("已断开", "Offline")}
          detail={stale() ? copy("数据已过期", "Stale data") : copy("本地模拟设备", "Simulated device")} />
        <PlotMetric testID="plot-peak" label={copy("视窗峰值 · MB/s", "Peak · MB/s")} value={peak().toFixed(1)}
          detail={copy("原始接收数据", "Raw inbound samples")} />
        <PlotMetric testID="plot-alarm" label={copy("累计越限", "Total alarms")} value={number(status().alarms)}
          alert={status().alarms > 0} detail={copy("接收范围 12 – 85", "Inbound range 12 – 85")} />
        <PlotMetric testID="plot-drops" label={copy("乱序 / 跳过", "Late / Skipped")} value={status().late + " / " + skipped()}
          detail={copy("单路容量 ", "Per channel ") + number(capacity)} />
      </View>
      <View style={card()}>
        <View style={row}>
          <Text style={title()}>{copy("双向流量 · MB/s", "Traffic · MB/s")}</Text>
          <Text style={{ ...note(), color: token("chart-1") }}>{copy("━ 接收 ↑", "━ Inbound ↑")}</Text>
          <Text style={{ ...note(), color: token("chart-2") }}>{copy("━ 发送 ↓", "━ Outbound ↓")}</Text>
          <Text testID="plot-state" style={title()}>{mode() === "live" ? copy("跟踪中", "Live") :
            mode() === "paused" ? copy("已暂停", "Paused") : copy("回放 2×", "Replay 2×")}</Text>
          <If when={gaps() > 0}>
            <Text testID="plot-gaps" style={{ ...note(), color: theme.tokens.danger }}>
              {copy("数据缺口 ", "Gaps ") + gaps()}
            </Text>
          </If>
          <Text testID="plot-range" style={note()}>{clock(viewport().from) + " – " + clock(viewport().to) + " UTC"}</Text>
        </View>
        <SignalPlot testID="plot-signals" data={primary()} secondary={secondary()} range={viewport()} height={188}
          domain={[-120, 120]} limits={[12, 85]} summary={copy("接收为正，发送为负。接收上下限 85 和 12", "Inbound positive, outbound negative. Inbound limits 12 and 85")}
          formatTime={t => clock(t).slice(3, 11)} formatValue={n => n.toFixed(1) + " MB/s"} />
        <View style={row}>
          <Button testID="plot-pause" size="small" label={copy("暂停", "Pause")} disabled={mode() === "paused"}
            onPress={() => mode.set("paused")} />
          <Button testID="plot-replay" size="small" appearance="secondary" label={copy("回放", "Replay")}
            onPress={() => {
              const end = mode() === "paused" && viewport().to < bounds().to - 4000 ? viewport().to : bounds().from + span();
              draw(plotViewport(bounds(), span(), end));
              replayAt = Date.now();
              mode.set("replay");
            }} />
          <Button testID="plot-follow" size="small" appearance="secondary" label={copy("跟踪最新", "Follow")} onPress={follow} />
          <PlotNavigator testID="plot-history" label={copy("拖动查看历史", "Browse history")} bounds={bounds()}
            value={viewport()} onChange={seek} />
          {[1, 5, 10, 20].map(seconds => <Toggle testID={"plot-zoom-" + seconds} label={seconds + " s"} size="small"
            pressed={span() === seconds * 1000} onPressedChange={() => zoom(seconds * 1000)} />)}
        </View>
        <Text style={note()}>{expired() ? copy("当前快照已移出缓冲区，拖动可返回保留的历史。", "Snapshot expired. Drag to return to retained history.") :
          copy("拖动滑块查看历史。仅暂停画面，采集和告警持续运行。", "Scrub to inspect history. Acquisition and alarms continue while paused.")}</Text>
      </View>
      <View style={{ ...card(), ...row }}>
        <Text accessibilityLiveRegion="polite" style={{ ...title(), color: event() ? theme.tokens.danger : theme.tokens.text }}>
          {event() ? copy("最近越限 ", "Latest alarm ") + clock(event()!.time) + " UTC · " + event()!.value + " MB/s" : copy("暂无越限记录", "No alarms")}
        </Text>
        {event() ? <Button testID="plot-inspect" label={copy("定位尖峰", "Inspect peak")} size="small" appearance="secondary"
          disabled={event()!.time < bounds().from} onPress={() => {
            span.set(1000);
            seek(plotViewport(rx.range!, 1000, event()!.time + 500));
          }} /> : null}
      </View>
    </View>
  );
}

export function PlotStudio() {
  const { copy, note } = usePanel();
  const monitor = signal(false);
  return (
    <View testID="plot-studio" style={{ gap: 14 }}>
      <View style={row}>
        <Toggle testID="plot-tab-sales" label={copy("业务统计", "Business")} pressed={!monitor()} onPressedChange={() => monitor.set(false)} />
        <Toggle testID="plot-tab-monitor" label={copy("工业监控", "Monitoring")} pressed={monitor()} onPressedChange={() => monitor.set(true)} />
        <Text style={note()}>{monitor() ? copy("本地模拟数据，不连接设备", "Simulated data, no hardware connected")
          : copy("固定样本 · 2026 年 6 月", "Reference data · June 2026")}</Text>
      </View>
      {monitor() ? <Monitor /> : <Business />}
    </View>
  );
}
