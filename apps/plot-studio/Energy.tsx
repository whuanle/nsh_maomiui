import { computed, signal, Text, token, View } from "nsh";
import { Button as RowButton } from "nsh/base";
import { Button, DataTable, Progress, Slider, Switch, ToggleGroup, typography, useLayoutWidth } from "maomi-ui";
import { BidirectionalBarPlot, ComboPlot, HistogramPlot, PlotMetric, WaterfallPlot } from "maomi-ui-plot";
import { PlotExport } from "../../cases/plot-export";
import { change, tariff, type EnergyReport } from "./readings";
import { Icon } from "./Icons";

const row = { flexDirection: "row", alignItems: "center", gap: 10 } as const;
const panel = () => ({ minWidth: 0, borderRadius: 12, borderWidth: 1, borderColor: token("border"),
  backgroundColor: token("card"), padding: 16, gap: 10 });
const note = () => ({ ...typography.body, color: token("muted-foreground") });
const title = () => ({ ...typography.subtitle, color: token("foreground"), fontWeight: "600" } as const);
const number = new Intl.NumberFormat("zh-CN");
const currency = new Intl.NumberFormat("zh-CN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const money = (cents: number) => currency.format(cents / 100);

function Projection(props: { report: EnergyReport }) {
  const r = props.report;
  return <View testID="projection" style={{ ...panel(), ...row, flexWrap: "wrap", gap: 22 }}>
    <View style={{ flexGrow: 1, flexBasis: 320 }}>
      <View style={row}>
        <Text style={{ ...title(), flex: 1 }}>峰时用电转到谷时</Text>
        <Text style={{ ...title(), color: token("primary") }}>{r.shift() + "%"}</Text>
        <Button label="归零" appearance="subtle" size="small" testID="shift-clear" onPress={() => r.shift.set(0)} />
      </View>
      <Slider testID="shift-slider" accessibilityLabel="转移峰时用电百分比" min={0} max={50} step={5} value={r.shift()}
        onChange={value => { if (typeof value === "number") r.shift.set(value); }} />
      <Text style={note()}>{"每千瓦时峰时 " + money(tariff.peak) + " 元，谷时 " + money(tariff.valley) + " 元。仅测算当前选区。"}</Text>
    </View>
    <View style={{ ...row, gap: 22 }}>
      <View style={{ gap: 6 }}>
        <Text style={note()}>转移电量</Text>
        <Text style={title()}>{number.format(r.shifted()) + " kWh"}</Text>
      </View>
      <View style={{ gap: 6 }}>
        <Text style={note()}>预计电费</Text>
        <Text style={title()}>{"¥" + money(r.current().cents - r.saved())}</Text>
      </View>
      <View style={{ gap: 6 }}>
        <Text style={note()}>预计节省</Text>
        <Text testID="projection-saving" style={{ ...title(), color: token("primary") }}>{"¥" + money(r.saved())}</Text>
      </View>
    </View>
  </View>;
}

function Trend(props: { report: EnergyReport; stacked: boolean }) {
  const r = props.report;
  const unit = () => r.costs() ? " 元" : " kWh";
  const show = signal(true);
  const hidden = signal<string[]>([]);
  const summary = computed(() => {
    const days = r.daily().map(d => ({ key: d.key, value: d.values.peak + d.values.valley }));
    const mean = days.reduce((sum,d) => sum+d.value,0) / days.length;
    const high = days.reduce((a,b) => a.value >= b.value ? a : b);
    return { mean, high, above: days.filter(d => d.value > mean).length };
  });
  const label = (v: number) => (r.costs() ? currency : number).format(Math.round(v * 100) / 100);
  const complete = () => !hidden().includes("peak") && !hidden().includes("valley");
  return <View style={{ ...panel(), ...(props.stacked ? {} : { flex: 1 }) }}>
    <View style={{ ...row, flexWrap: "wrap" }}>
      <Text style={{ ...title(), flexGrow: 1 }}>{"峰谷趋势  / " + unit()}</Text>
      <ToggleGroup size="small" accessibilityLabel="图表指标" value={r.costs() ? "costs" : "kwh"}
        allowDeselect={false} options={[
          { value: "kwh", label: "用电量", testID: "metric-kwh" }, { value: "costs", label: "电费", testID: "metric-cost" },
        ]} onValueChange={value => r.costs.set(value === "costs")} />
    </View>
    <ComboPlot legend testID="energy-trend" summary="点击日期或拖动选择区间，查看指标、区域排行和明细" height={222}
      hidden={hidden()} onHiddenChange={hidden.set}
      annotations={show() && complete() ? [
        { value: summary().mean, label: "日均 " + label(summary().mean), color: token("chart-5") },
        { at: summary().high.key, series: "valley", label: "最高 " + label(summary().high.value), color: token("chart-2") },
      ] : []}
      data={r.daily()} series={[
        { key: "peak", label: "峰时", kind: "bar", stack: "total", unit: unit() },
        { key: "valley", label: "谷时", kind: "bar", stack: "total", unit: unit() },
        { key: "previous", label: "上周合计", kind: "line", dashed: true, unit: unit() },
      ]}
      interval={r.selection()} onBrush={r.selection.set} onSelect={r.selectDate} />
    <View style={{ ...row, flexWrap: "wrap" }}>
      <Switch testID="energy-guides" label="本周标注" checked={show()} disabled={!complete()} onChange={show.set} />
      <Text testID="energy-reference" style={{ ...note(), flexGrow: 1 }}>
        {complete() ? "本周日均 " + label(summary().mean) + unit() + " · " + summary().above + " 天高于均值 · 最高 " + summary().high.key
          : "同时显示峰时和谷时可查看每日合计标注"}
      </Text>
    </View>
  </View>;
}

function Ranking(props: { report: EnergyReport; stacked: boolean }) {
  const r = props.report;
  const total = computed(() => r.ranking().reduce((sum, row) => sum + row.value, 0));
  return <View style={{ ...panel(), ...(props.stacked ? {} : { width: 320 }), justifyContent: "space-between" }}>
    <View style={row}>
      <Text style={{ ...title(), flex: 1 }}>{r.costs() ? "区域电费排行" : "区域用电排行"}</Text>
      <Text style={note()}>{r.period()}</Text>
    </View>
    {r.ranking().map(({ name, value }, index) => (
      <RowButton testID={"rank-" + name[0]} selected={r.site() === name} accessibilityLabel={"筛选" + name}
        class="focus-visible:outline-2! focus-visible:outline-ring!"
        onPress={() => r.site.set(r.site() === name ? "" : name)}
        style={{ gap: 8, padding: 5, borderRadius: 7, backgroundColor: r.site() === name ? token("accent") : "transparent" }}
        hoverStyle={{ backgroundColor: token("secondary") }}>
        <View style={{ ...row, gap: 8 }}>
          <Text style={note()}>{"0" + (index + 1)}</Text>
          <Text style={{ ...note(), flex: 1, fontWeight: "600", color: token("foreground") }}>{name}</Text>
          <Text style={{ ...note(), color: token("foreground") }}>{r.costs() ? "¥" + money(value) : number.format(value) + " kWh"}</Text>
          <Text style={{ ...note(), textAlign: "right", width: 44 }}>{(value / total() * 100).toFixed(1) + "%"}</Text>
        </View>
        <Progress size="small" value={value} max={total()} />
      </RowButton>
    ))}
    <Text style={note()}>{r.site() ? "再次点击已选区域查看全园" : "点击区域查看该区的用电趋势"}</Text>
  </View>;
}

function Details(props: { report: EnergyReport }) {
  const r = props.report;
  return <View style={panel()}>
    <View style={{ ...row, flexWrap: "wrap" }}>
      <Text testID="energy-count" style={title()}>{"用电明细 · " + r.records().length}</Text>
      <Text style={{ ...note(), flexGrow: 1 }}>{(r.site() || "全部区域") + "  /  " + r.period()}</Text>
      <Button testID="peak-day" size="small" label="定位最高用电日" appearance="subtle" color="primary"
        onPress={() => r.selectDate(r.date(r.peakDay()[0]))} />
    </View>
    <DataTable accessibilityLabel="用电明细" testID="energy-grid" size="small" style={{ height: 32 * Math.min(5, r.records().length + 1) }}
      rows={r.records().map(item => [r.date(item.day), item.site, number.format(item.peak), number.format(item.valley),
        number.format(item.kwh), money(item.cents)])}
      columns={[
        { key: "date", title: "日期", width: 70, grow: 1 }, { key: "site", title: "区域", width: 96, grow: 1 },
        { key: "peak", title: "峰时 (kWh)", width: 88, align: "end", grow: 1 },
        { key: "valley", title: "谷时 (kWh)", width: 88, align: "end", grow: 1 },
        { key: "kwh", title: "合计 (kWh)", width: 88, align: "end", grow: 1 },
        { key: "cny", title: "电费 (元)", width: 84, align: "end", grow: 1 },
      ]} />
    <PlotExport id="energy-csv" columns={["date_utc+08", "site", "peak_kwh", "valley_kwh", "total_kwh", "cost_cny"]}
      rows={r.records().map(item => ["2026-" + r.date(item.day).replace("/", "-"), item.site, item.peak, item.valley, item.kwh, item.cents / 100])} />
  </View>;
}

function Breakdown(props: { report: EnergyReport }) {
  const r = props.report;
  const mode = signal<"pairs" | "balance" | "distribution">("pairs");
  const unit = () => r.costs() ? "元" : "kWh";
  const amount = (total: { kwh: number; cents: number }) => r.costs() ? total.cents / 100 : total.kwh;
  const periodValue = (kwh: number, rate: number) => r.costs() ? kwh * rate / 100 : kwh;
  const pairs = computed(() => [...new Set(r.records().map(item => item.site))].map(site => {
    const records = r.records().filter(item => item.site === site);
    const peak = records.reduce((sum,v) => sum + v.peak,0);
    const valley = records.reduce((sum,v) => sum + v.valley,0);
    return { key: site, label: site, left: periodValue(peak,tariff.peak), right: periodValue(valley,tariff.valley) };
  }));
  const balance = computed(() => [
    { key: "previous", label: "上周同期", value: amount(r.previous()) },
    { key: "peak", label: "峰时变化", value: periodValue(r.current().peak-r.previous().peak,tariff.peak) },
    { key: "valley", label: "谷时变化", value: periodValue(r.current().valley-r.previous().valley,tariff.valley) },
    { key: "current", label: "本期", total: true },
  ]);
  return <View style={panel()}>
    <View style={{ ...row, flexWrap: "wrap" }}>
      <Text style={{ ...title(), flexGrow: 1 }}>{"选区分析  /  " + unit()}</Text>
      <ToggleGroup size="small" accessibilityLabel="分析方式" value={mode()} allowDeselect={false}
        options={[
          { value: "pairs", label: "峰谷对比", testID: "analysis-pairs" },
          { value: "balance", label: "环比拆解", testID: "analysis-balance" },
          { value: "distribution", label: "读数分布", testID: "analysis-distribution" },
        ]} onValueChange={next => { if (next) mode.set(next); }} />
    </View>
    {mode() === "pairs" ? <BidirectionalBarPlot testID="energy-pairs" data={pairs()} labels={["峰时","谷时"]}
      height={Math.max(128, pairs().length * 44)} summary="左侧峰时，右侧谷时。点选区域查看该区明细。"
      onSelect={r.site.set} selected={r.site()} formatTooltip={(_,i) => {
        const item = pairs()[i];
        return item.label + " · 峰时 " + number.format(item.left) + " · 谷时 " + number.format(item.right) + " " + unit();
      }} /> : mode() === "balance" ?
      <WaterfallPlot testID="energy-balance" data={balance()} selected="current"
        summary="按峰时和谷时拆解本期与上周同期的差额"
        format={n => (r.costs() ? currency.format(n) : number.format(n)) + " " + unit()} /> :
      <HistogramPlot testID="energy-distribution" data={r.records().map(amount)}
        summary={"按区域、按天统计，共 " + r.records().length + " 条读数。纵轴为记录数。"} />}
  </View>;
}

export function Energy(props: { report: EnergyReport }) {
  const r = props.report;
  const layout = useLayoutWidth();
  const stacked = () => layout.width() < 860;
  const narrow = () => layout.width() < 720;
  const pair = () => ({ flexDirection: "row", ...(narrow() ? {} : { flex: 1 }), gap: 12 } as const);
  const projection = signal(false);
  const filtered = () => !!(r.site() || r.selection());
  return <View onLayout={layout.onLayout} style={{ gap: 12 }}>
    <View style={{ ...row, flexDirection: narrow() ? "column" : "row", alignItems: narrow() ? "stretch" : "center" }}>
      <View style={{ flexGrow: 1, gap: 5 }}>
        <Text style={{ ...typography.heading, fontWeight: "700", color: token("foreground") }}>园区用电分析</Text>
        <Text testID="energy-filter" style={note()}>{(r.site() || "全部区域") + "  /  2026 年 " + r.period() + (stacked() ? "  ·  本地模拟" : "  ·  UTC+8")}</Text>
      </View>
      <View style={row}>
        <ToggleGroup accessibilityLabel="分析周" value={r.week()} allowDeselect={false}
          options={[{ label: "6 月 8–14 日", value: "8", testID: "week-8" }, { label: "6 月 15–21 日", value: "15", testID: "week-15" }]}
          onValueChange={value => { if (value) r.changeWeek(value); }} />
        <Button label="清除筛选" testID="clear" appearance="secondary" disabled={!filtered()} onPress={r.clear} />
        <Button label={projection() ? "收起测算" : "移峰测算"} testID="simulate" iconStart={<Icon name="shift" color={token("primary-foreground")} />}
          onPress={() => projection.set(!projection())} />
      </View>
    </View>
    <View style={{ flexDirection: narrow() ? "column" : "row", gap: 12 }}>
      <View style={pair()}>
        <PlotMetric testID="energy-total" label="用电量 · kWh" value={number.format(r.current().kwh)}
          detail={"较上周  " + change(r.current().kwh, r.previous().kwh)} />
        <PlotMetric testID="energy-cost" label="电费 · 元" value={money(r.current().cents)}
          detail={"较上周  " + change(r.current().cents, r.previous().cents)} />
      </View>
      <View style={pair()}>
        <PlotMetric label="峰时用电占比" value={(100 * r.current().peak / r.current().kwh).toFixed(1) + "%"}
          detail={"峰时  " + number.format(r.current().peak) + " kWh"} />
        <PlotMetric label="单日最高 · kWh" value={number.format(r.peakDay()[1].sum)} detail={r.date(r.peakDay()[0])} />
      </View>
    </View>
    <If when={projection()}><Projection report={r} /></If>
    <View style={{ flexDirection: stacked() ? "column" : "row", gap: 14 }}>
      <Trend report={r} stacked={stacked()} />
      <Ranking report={r} stacked={stacked()} />
    </View>
    <Breakdown report={r} />
    <Details report={r} />
  </View>;
}
