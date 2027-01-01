import { PlotWall } from "./plot-wall";
import { PlotExport } from "./plot-export";
import { PlotController } from "./plot-controller";
import { PlotExplorer } from "./plot-explorer";
import { batch, cleanup, computed, effect, lifecycle, signal, Text, token, View, type JSX } from "nsh";
import { Button, DataTable, Progress, Select, Toggle, typography, useI18n, useLayoutWidth, usePageActive, useTheme, useWindowInfo } from "maomi-ui";
import {
  PlotMetric, PlotNavigator, SignalPlot, TrendPlot, compareCalendar, createPlotRefresh, createSampleBuffer, groupSummary,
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
  day, week: Math.floor(day / 7), date: "06/" + String(day + 1).padStart(2, "0"),
  region, units: units + (day * 17 + region * 23) % 35, price: [32, 26, 45][region],
})));
const revenue = (item: typeof sales[number]) => item.units * item.price;

type DemoProps = { footer?: (name: string) => JSX.Element };

function Business(props: DemoProps) {
  const { copy, number, card, title, note } = usePanel();
  const layout = useLayoutWidth();
  const week = signal(1);
  const region = signal(-1);
  const day = signal<string | undefined>(undefined);
  const overlay = signal("average");
  const selected = signal<string | undefined>(undefined);
  const name = (id: number) => id < 0 ? copy("全部区域", "All regions") : copy(regions[id][0], regions[id][1]);
  const period = (index: number) => index ? "06/08 – 06/14" : "06/01 – 06/07";
  const all = computed(() => sales.filter(item => region() < 0 || item.region === region()));
  const weekly = computed(() => all().filter(item => item.week === week()));
  const rows = computed(() => weekly().filter(item => !day() || item.date === day()));
  const dates = computed(() => [...new Set(weekly().map(item => item.date))]);
  function changeWeek(index: number) {
    batch(() => { week.set(index); day.set(undefined); selected.set(undefined); });
  }
  function changeArea(id: number) { batch(() => { region.set(id); selected.set(undefined); }); }
  function changeDay(key?: string) { batch(() => { day.set(key); selected.set(undefined); }); }
  // Local midnight plus 30 minutes in UTC+8 is still the previous UTC date.
  // Prior-year units are a deterministic, separate simulation sample.
  const history = computed(() => all().flatMap(item => [
    { time: Date.UTC(2026, 5, item.day, 16, 30), value: revenue(item) },
    { time: Date.UTC(2025, 5, item.day, 16, 30),
      value: Math.round(item.units * (.83 + .05 * item.region)) * item.price },
  ]));
  const baseline = (period: "year" | "week") => new Map(compareCalendar(history(), { period, offsetMinutes: 480 })
    .filter(record => record.date.startsWith("2026-")).map(record => [record.date.slice(5).replace("-", "/"), record.previous]));
  const lastYear = computed(() => baseline("year"));
  const lastWeek = computed(() => baseline("week"));
  const trend = computed(() => {
    const data = [...groupSummary(rows(), item => item.date, revenue)];
    const average = movingAverage(data.map(([, item]) => item.sum), 3);
    return data.map(([date, entry], i) => ({ key: date, label: date, value: entry.sum,
      comparison: overlay() === "year" ? lastYear().get(date) ?? undefined : overlay() === "average" ? average[i]! : undefined }));
  });
  const ranking = computed(() => [...groupSummary(rows(), item => item.region, revenue)]
    .sort((a, b) => b[1].sum - a[1].sum));
  const total = computed(() => summarize(trend().map(point => point.value)));
  function reference(data: Map<string, number | null>) {
    const totals = summarize(trend().map(p => data.get(p.key)));
    return totals.missing ? null : totals.sum;
  }
  function ratio(previous: number | null, label: string, fallback: string) {
    const change = relativeChange(total().sum, previous);
    return change == null ? fallback : label + (change > 0 ? "+" : "") + (change * 100).toFixed(1) + "%";
  }
  const delta = () => ratio(reference(lastWeek()), copy("周环比 ", "vs. prior week "), copy("无上周数据", "No preceding week"));
  const prior = () => reference(lastYear());
  const currentRows = computed(() => rows().filter(item => !selected() || item.date === selected()));
  const details = computed(() => currentRows().map(item =>
    [item.date, name(item.region), number(item.units), number(item.price), number(revenue(item))]));
  return (
    <View testID="plot-business" onLayout={layout.onLayout} style={{ gap: 12 }}>
      <View style={row}>
        {[0, 1].map(index => <Toggle size="small" testID={"plot-week-" + index} label={period(index)}
          pressed={week() === index} onPressedChange={() => changeWeek(index)} />)}
        <View style={{ width: 6 }} />
        {[-1, 0, 1, 2].map(id => <Toggle size="small" testID={"plot-region-" + id} label={name(id)}
          pressed={region() === id} onPressedChange={() => changeArea(id)} />)}
        <Select testID="plot-day-filter" accessibilityLabel={copy("统计日", "Reporting day")} value={day() ?? "all"}
          items={[{ value: "all", title: copy("整周", "Whole week") }, ...dates().map(date => ({ value: date, title: date }))]}
          onChange={value => changeDay(value && value !== "all" ? value : undefined)} />
        <Text style={note()}>UTC+8</Text>
      </View>
      {/* @demo */}
      <View style={{ ...row, alignItems: "stretch" }}>
        <PlotMetric testID="plot-revenue" label={copy("销售额 · 元", "Revenue · CNY")} value={number(total().sum)} detail={delta()} />
        <PlotMetric label={copy("销量 · 件", "Units sold")} value={number(summarize(rows().map(r => r.units)).sum)}
          detail={name(region())} />
        <PlotMetric label={copy("单日峰值 · 元", "Daily peak · CNY")} value={number(total().max!)}
          detail={trend().find(r => r.value === total().max)?.label} />
        <PlotMetric label={copy("单日中位数 · 元", "Median day · CNY")}
          value={number(quantile(trend().map(point => point.value), 0.5)!)} detail={day() ?? period(week())} />
        <PlotMetric testID="plot-yoy" label={copy("去年同期 · 元", "Prior year · CNY")} value={prior() == null ? "—" : number(prior()!)}
          detail={ratio(prior(), copy("同比 ", "YoY "), copy("基期不可比", "No comparable baseline"))} />
      </View>
      {props.footer?.("PlotMetric")}
      <View style={{ flexDirection: layout.width() >= 770 ? "row" : "column", gap: 12 }}>
        <View style={{ ...card(), ...(layout.width() >= 770 ? { flex: 1 } : {}) }}>
          {/* @demo */}
          <View style={row}>
            <Text style={title()}>{copy("销售趋势", "Sales trend")}</Text>
            <Text style={{ ...note(), color: token("chart-1") }}>{copy("■ 销售额", "■ Revenue")}</Text>
            <Toggle testID="plot-average" label={copy("三日均线", "3-day average")} size="small" pressed={overlay() === "average"}
              onPressedChange={next => overlay.set(next ? "average" : "none")} />
            <Toggle testID="plot-yoy-line" label={copy("去年同期", "Prior year")} size="small" pressed={overlay() === "year"}
              onPressedChange={next => overlay.set(next ? "year" : "none")} />
          </View>
          <TrendPlot testID="plot-trend" data={trend()} selected={selected()} onSelect={selected.set}
            summary={copy("按日销售额，点击柱形筛选明细", "Daily revenue, select a bar to filter details")}
            describe={point => point.label + " · ¥" + number(point.value) + (point.comparison == null ? "" : " / ¥" + number(Math.round(point.comparison)))} />
          {props.footer?.("TrendPlot")}
        </View>
        <View style={{ ...card(), width: layout.width() >= 770 ? 242 : undefined }}>
          {/* @demo */}
          <Text style={title()}>{copy("区域销售排名", "Regional sales")}</Text>
          {ranking().map(([id, entry], index) => (
            <View style={{ gap: 5, marginTop: 10 }}>
              <View style={row}>
                <Text style={note()}>{"0" + (index + 1)}</Text>
                <Text style={{ ...title(), flex: 1 }}>{name(id)}</Text>
                <Button testID={"plot-rank-" + id} size="small" variant="text"
                  label={"¥" + number(entry.sum) + (region() === id ? copy(" · 全部", " · All") : "")}
                  onPress={() => changeArea(region() === id ? -1 : id)} />
              </View>
              <Progress size="small" value={entry.sum} max={ranking()[0][1].sum} />
            </View>
          ))}
          {props.footer?.("Ranking")}
        </View>
      </View>
      <View style={card()}>
        {/* @demo */}
        <View style={row}>
          <Text testID="plot-count" style={title()}>{copy("销售明细", "Sales details") + " · " + details().length}</Text>
          <Select testID="plot-date" accessibilityLabel={copy("选择日期", "Select day")} value={selected() ?? "all"}
            items={[{ value: "all", title: copy("全部日期", "All days") }, ...trend().map(p => ({ value: p.key, title: p.label }))]}
            onChange={value => selected.set(value && value !== "all" ? value : undefined)} />
          {selected() && !day() ? <Button testID="plot-isolate" size="small" label={copy("仅统计这一天", "Use this day")}
            onPress={() => changeDay(selected())} /> : null}
          <Button testID="plot-clear" label={copy("清除选区", "Clear selection")} size="small" disabled={!selected() && !day()}
            appearance="secondary" onPress={() => changeDay()} />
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
        <PlotExport id="plot-export-sales" columns={["date_utc+08", "region", "units", "price_cny", "revenue_cny"]}
          rows={currentRows().map(item => ["2026-" + item.date.replace("/", "-"), name(item.region), item.units, item.price, revenue(item)])} />
        {props.footer?.("Sales")}
      </View>
    </View>
  );
}

const clock = (time: number) => new Date(time).toISOString().slice(11, 23);

function Monitor(props: DemoProps) {
  const { copy, card, title, note, number } = usePanel();
  const theme = useTheme();
  const layout = useLayoutWidth();
  const rate = signal(200);
  const span = signal(10000);
  const online = signal(true);
  const mode = signal<"live" | "paused" | "replay">("live");
  const alarm = signal<PlotSample | undefined>(undefined);
  let latestAlarm: PlotSample | undefined;
  const markers = signal<number[]>([]);
  const control = signal(false);
  const rxVisible = signal(true), txVisible = signal(true);
  const measured = signal(0);
  let baseline = 46;
  const gapsLog = signal<{ from: number; to: number; reason: "offline" | "budget"; skipped: number }[]>([]);
  function recordLoss(from: number, to: number, reason: "offline" | "budget", skipped: number) {
    gapsLog.update(rows => [{ from, to, reason, skipped }, ...rows].slice(0, 20));
  }
  const capacity = 120000;
  const rx = createSampleBuffer({ capacity, lower: 12, upper: 85, onAlarm: point => { if (!latestAlarm || point.time - latestAlarm.time > 250 || point.value >= 110) latestAlarm = point; } });
  const tx = createSampleBuffer({ capacity });
  const acquisition = (time: number, spike = false, breakBefore = false) => {
    const t = time / 1000;
    rx.push(time, spike ? 112 : baseline + 16 * Math.sin(t * 4) + 12 * Math.cos(t * 7) + 4 * Math.sin(t * 80), breakBefore);
    tx.push(time, -30 + 9 * Math.sin(t * 3) + 6 * Math.cos(t * 8), breakBefore);
  };
  const started = Date.now();
  for (let n = started - 30000; n <= started; n += 5) acquisition(n);
  measured.set(rx.latest!.value);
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
    if (control()) measured.set(rx.latest!.value);
    if (latestAlarm && alarm() !== latestAlarm) {
      alarm.set(latestAlarm);
      markers.update(times => [...times.filter(t => t >= range.from), latestAlarm!.time].slice(-24));
    }
    if (mode() === "live") draw(plotViewport(range, span()));
  });
  let replayAt = started;
  // Acquisition is batched, capped after a stall and never blocked by a frozen viewport.
  function collect() {
    const now = Date.now();
    if (online()) {
      const step = 1000 / rate();
      const pending = Math.floor((now - previous) / step);
      if (pending > 500) {
        const from = previous;
        dropped += pending - 500;
        previous += (pending - 500) * step;
        recordLoss(from, previous + step, "budget", pending - 500);
      }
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
  }
  const active = usePageActive();
  const windowInfo = useWindowInfo();
  const acquiring = computed(() => active() && lifecycle() !== "background" && !windowInfo.state?.minimized);
  effect(() => {
    if (!acquiring()) return;
    const timer = setInterval(collect, 50);
    return () => clearInterval(timer);
  });
  cleanup(() => refresh.dispose());
  const outage = () => {
    if (online()) online.set(false);
    else {
      // Never fabricate samples over an outage.
      previous = Math.max(Date.now(), rx.range!.to + 1);
      recordLoss(rx.range!.to, previous, "offline", 0);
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
        <Toggle testID="plot-control-open" size="small" label={copy("模拟设定", "Simulate settings")}
          pressed={control()} onPressedChange={next => { if (next) measured.set(rx.latest!.value); control.set(next); }} />
      </View>
      <PlotController visible={control()} online={online()} measurement={measured()} onReadback={n => { baseline = n; }} />
      {/* @demo */}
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
      {props.footer?.("Telemetry")}
      <View style={card()}>
        {/* @demo */}
        <View style={row}>
          <Text style={title()}>{copy("双向流量 · MB/s", "Traffic · MB/s")}</Text>
          <Toggle testID="plot-rx" label={copy("接收 ↑", "Inbound ↑")} size="small"
            pressed={rxVisible()} disabled={!txVisible()} onPressedChange={rxVisible.set} />
          <Toggle testID="plot-tx" label={copy("发送 ↓", "Outbound ↓")} size="small"
            pressed={txVisible()} disabled={!rxVisible()} onPressedChange={txVisible.set} />
          <Text testID="plot-state" style={title()}>{mode() === "live" ? copy("跟踪中", "Live") :
            mode() === "paused" ? copy("已暂停", "Paused") : copy("回放 2×", "Replay 2×")}</Text>
          <If when={gaps() > 0}>
            <Text testID="plot-gaps" style={{ ...note(), color: theme.tokens.danger }}>
              {copy("数据缺口 ", "Gaps ") + gaps()}
            </Text>
          </If>
          <Text testID="plot-range" style={note()}>{clock(viewport().from) + " – " + clock(viewport().to) + " UTC"}</Text>
        </View>
        <SignalPlot testID="plot-signals" data={primary()} secondary={txVisible() ? secondary() : undefined}
          hidePrimary={!rxVisible()} alarmTimes={markers()} range={viewport()} height={188}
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
        {props.footer?.("SignalPlot")}
      </View>
      <View style={{ ...card(), ...row }}>
        <Text accessibilityLiveRegion="polite" style={{ ...title(), color: event() ? theme.tokens.danger : theme.tokens.text }}>
          {event() ? copy("最近越限 ", "Latest alarm ") + clock(event()!.time) + " UTC · " + event()!.value.toFixed(1) + " MB/s" : copy("暂无越限记录", "No alarms")}
        </Text>
        {event() ? <Button testID="plot-inspect" label={copy("定位尖峰", "Inspect peak")} size="small" appearance="secondary"
          disabled={event()!.time < bounds().from} onPress={() => {
            span.set(1000);
            seek(plotViewport(rx.range!, 1000, event()!.time + 500));
          }} /> : null}
      </View>
      <View style={card()}>
        {/* @demo */}
        <View style={row}>
          <Text style={title()}>{copy("数据完整性", "Data integrity")}</Text>
          <Text testID="plot-integrity" style={note()}>{copy("重复 / 无效 / 覆盖 ", "Duplicates / invalid / evicted ")
            + status().duplicate + " / " + status().invalid + " / " + status().evicted}</Text>
          <Button testID="plot-duplicate" size="small" label={copy("重复包", "Duplicate")} disabled={!online()}
            appearance="secondary" onPress={() => { rx.push(rx.range!.to, 0); refresh.request(); }} />
          <Button testID="plot-invalid" size="small" label={copy("无效值", "Invalid")} disabled={!online()}
            appearance="secondary" onPress={() => { rx.push(rx.range!.to + 1, NaN); refresh.request(); }} />
        </View>
        <Text style={note()}>{copy("缺口两端为实际采样，保留最近 20 次。断线期间数量未知。", "Last 20 gaps between real samples. Offline counts are unknown.")}</Text>
        <PlotExport id="plot-export-gaps" columns={["before_ms", "after_ms", "reason", "missing_count"]}
          rows={gapsLog().map(gap => [gap.from, gap.to, gap.reason, gap.reason === "offline" ? null : gap.skipped])} />
        {gapsLog().map((gap, i) => <View style={row}>
          <Text testID={"plot-gap-" + i} style={note()}>{clock(gap.from) + " – " + clock(gap.to) + " UTC · " +
            (gap.reason === "offline" ? copy("断线", "Offline") : copy("超预算 ", "Over budget ") + gap.skipped)}</Text>
          <Button size="small" testID={"plot-gap-seek-" + i} appearance="secondary" disabled={gap.from < bounds().from}
            label={copy("查看区间", "Inspect")} onPress={() => {
              const width = Math.max(1000, gap.to - gap.from + 400);
              span.set(width); seek(plotViewport(rx.range!, width, gap.to + 200));
            }} />
        </View>)}
        {props.footer?.("Gaps")}
      </View>
    </View>
  );
}

export function PlotStudio(props: DemoProps = {}) {
  const { copy, note } = usePanel();
  const page = signal("sales");
  return (
    <View testID="plot-studio" style={{ gap: 14 }}>
      <View style={row}>
        <Toggle testID="plot-tab-sales" label={copy("业务统计", "Business")} pressed={page() === "sales"} onPressedChange={() => page.set("sales")} />
        <Toggle testID="plot-tab-monitor" label={copy("工业监控", "Monitoring")} pressed={page() === "monitor"} onPressedChange={() => page.set("monitor")} />
        <Toggle testID="plot-tab-explore" label={copy("专业图表", "Explorer")} pressed={page() === "explore"} onPressedChange={() => page.set("explore")} />
        <Toggle testID="plot-tab-wall" label={copy("监控大屏", "Wall")} pressed={page() === "wall"} onPressedChange={() => page.set("wall")} />
        <Text style={note()}>{page() === "monitor" || page() === "wall" ? copy("本地模拟数据，不连接设备", "Simulated data, no hardware connected")
          : copy("固定样本 · 2026 年 6 月", "Reference data · June 2026")}</Text>
      </View>
      {page() === "monitor" ? <Monitor footer={props.footer} /> : page() === "explore" ? <PlotExplorer footer={props.footer} /> : page() === "wall" ? <PlotWall footer={props.footer} /> : <Business footer={props.footer} />}
    </View>
  );
}
