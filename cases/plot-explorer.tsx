import { batch, computed, signal, Text, token, View, type JSX } from "nsh";
import { Button, DataTable, Toggle, typography, useI18n, useLayoutWidth, useTheme } from "maomi-ui";
import {
  BoxPlot, CandlestickPlot, ComboPlot, Dot, GaugePlot, Grid, NetworkPlot, Plot, PlotAxis, RegionMap, boxSummary,
  type ComboSeries, type MapRegion, type PlotCoordinate, type PlotInterval,
} from "maomi-ui-plot";

import { PlotExport } from "./plot-export";

const locations = [
  ["north", "北区", "North", .50, .03], ["west", "西区", "West", .07, .5],
  ["hub", "中区", "Hub", .50, .50], ["east", "东区", "East", .93, .5], ["south", "南区", "South", .50, .97],
] as const;
const geography: { center: PlotCoordinate; ring: PlotCoordinate[] }[] = [
  { center: [0, 2], ring: [[-5, 0], [-4, 3], [-2, 4], [3, 3], [5, 0], [2, 0], [0, 1], [-2, 0]] },
  { center: [-3, -1], ring: [[-5, 0], [-2, 0], [0, -1], [-2, -3], [-4, -2]] },
  { center: [0, 0], ring: [[-2, 0], [0, 1], [2, 0], [0, -1]] },
  { center: [3, -1], ring: [[0, -1], [2, 0], [5, 0], [4, -2], [2, -3]] },
  { center: [0, -2.4], ring: [[-2, -3], [0, -1], [2, -3], [1, -4], [-1, -4]] },
];
const sample = locations.map((_, zone) => [96, 117, 104, 134, 121, 142, 131].map((base, i) => {
  const accepted = base + (i * 17 + zone * 31) % 32 + zone * 6;
  const pending = 5 + (zone * 19 + i * 13) % 25;
  const speed = 42 + (i * 7 + zone * 3) % 15;
  const readings = [1, 4, -3, 2, 0, 5, -6, -4, i === 3 ? 29 : 8].map(n => speed + n);
  const key = "06/" + String(i + 8).padStart(2, "0");
  return { key, label: key, accepted, pending, distribution: boxSummary(readings)!,
    low: speed - 6, high: speed + 8, open: speed + (i % 2 ? 4 : -3), close: speed + (i % 2 ? -2 : 6),
    values: { accepted, pending, speed } };
}));
const routes = [
  { from: "west", to: "hub", weight: 9 }, { from: "north", to: "hub", weight: 16 },
  { from: "hub", to: "east", weight: 20 }, { from: "south", to: "east", weight: 4 },
  { from: "south", to: "west", weight: 1 },
];
const row = { flexDirection: "row", alignItems: "center", gap: 7, flexWrap: "wrap" } as const;
const ink = () => ({ ...typography.body, color: token("muted-foreground") });

function Card(props: { title: string; detail: string; children?: JSX.Element; grow?: number; narrow: boolean }) {
  const theme = useTheme();
  return <View style={{ ...(props.narrow ? {} : { flex: props.grow ?? 1 }), minWidth: 0,
    backgroundColor: theme.tokens.base, borderColor: theme.tokens.border, borderRadius: 12, borderWidth: 1,
    padding: Math.min(14, theme.metrics.panel), gap: 5 }}>
    <View style={row}>
      <Text style={{ ...typography.subtitle, fontWeight: "600", color: token("foreground") }}>{props.title}</Text>
      <Text style={ink()}>{props.detail}</Text>
    </View>
    {props.children}
  </View>;
}

/** Seven shifts and five fictional districts share a cursor and a closed date interval. */
export function PlotExplorer(props: { footer?: (name: string) => JSX.Element } = {}) {
  const i18n = useI18n();
  const t = (zh: string, en: string) => i18n.locale().startsWith("zh") ? zh : en;
  const layout = useLayoutWidth();
  const narrow = () => layout.width() < 760;
  const pair = () => ({ flexDirection: narrow() ? "column" as const : "row" as const, gap: 12 });
  const region = signal("hub");
  const areaCursor = signal<string | null>(null);
  const stacked = signal(true);
  const hidden = signal<string[]>([]);
  const cursor = signal<string | null>(null);
  const selected = signal<string | null>("06/11");
  const interval = signal<PlotInterval | null>(null);
  const zoom = signal<PlotInterval | null>(null);
  const within = (key: string, range: PlotInterval | null) => !range || key >= range.from && key <= range.to;
  const visible = computed(() => sample[locations.findIndex(r => r[0] === region())].filter(item => within(item.key, zoom())));
  const included = computed(() => visible().filter(item => within(item.key, interval())));
  const total = computed(() => included().reduce((n, item) => n + item.accepted + item.pending, 0));
  const ratio = computed(() => total() ? Math.round(1000 * included().reduce((n, item) => n + item.accepted, 0) / total()) / 10 : null);
  const areaName = (i: number) => t(locations[i][1], locations[i][2]);
  const regionTitle = () => areaName(locations.findIndex(area => area[0] === region()));
  const series = computed<ComboSeries[]>(() => [
    { key: "accepted", label: t("合格", "Accepted"), kind: "bar", color: token("chart-1"), stack: stacked() ? "units" : undefined },
    { key: "pending", label: t("待复检", "Retest"), kind: "bar", color: token("chart-4"), stack: stacked() ? "units" : undefined },
    { key: "speed", label: t("线速", "Speed"), kind: "line", color: token("chart-2"), axis: "right", unit: " m/min" },
  ]);
  const candles = computed(() => visible().map(({ key, label, low, high, open, close }) => ({ key, label, low, high, open, close })));
  const boxes = computed(() => visible().map(({ key, label, distribution }) => ({ key, label, ...distribution })));
  const nodes = computed(() => locations.map(([key, , , x, y], i) => ({
    key, label: areaName(i), x, y,
    value: sample[i].filter(point => within(point.key, interval() ?? zoom())).reduce((sum, point) => sum + point.accepted, 0),
  })));
  const coordinate = ([x, y]: PlotCoordinate): PlotCoordinate => [120 + x * .03, 30 + y * .02];
  const regions = computed<MapRegion[]>(() => nodes().map((node, i) => ({ ...node,
    rings: [geography[i].ring.map(coordinate)], labelAt: coordinate(geography[i].center),
  })));
  function select(key: string) { batch(() => { selected.set(key); interval.set(null); }); }
  function brush(range: PlotInterval | null) { interval.set(range); }
  function rescale(range: PlotInterval | null) {
    batch(() => {
      zoom.set(range); interval.set(null); cursor.set(null);
      if (!selected() || !within(selected()!, range)) selected.set(range?.from ?? "06/11");
    });
  }
  function toggle(key: string) {
    hidden.update(ids => ids.includes(key) ? ids.filter(id => id !== key) : ids.length < series().length - 1 ? [...ids, key] : ids);
  }
  const choice = () => interval() ?? zoom();
  const selectedDay = () => cursor() ?? selected();
  const bars = () => Number(!hidden().includes("accepted")) + Number(!hidden().includes("pending"));
  const legend = () => [
    bars() > 0 && t("左轴 件", "Left units"),
    !hidden().includes("speed") && t("右轴 m/min · 绿带 45 – 50", "Right m/min · Green band 45 – 50"),
  ].filter(Boolean).join(" · ");
  const shifts = computed(() => included().map(d => ({ key: d.key, speed: d.values.speed, accepted: d.accepted, pending: d.pending })));
  const scatter = computed(() => shifts().slice().sort((a, b) => a.speed - b.speed));
  const readout = () => {
    const point = shifts().find(d => d.key === selectedDay());
    return point ? point.key + " · " + point.speed + " m/min · " + point.accepted + t(" 件", " units")
      : t("悬停或用方向键查看读数", "Hover or use the arrow keys for values");
  };
  const axisText = () => ({ ...typography.caption, color: token("muted-foreground"), padding: 4 });
  return <View testID="plot-explorer" onLayout={layout.onLayout} style={{ gap: 12 }}>
    <View style={row}>
      {locations.map(([key], i) => <Toggle testID={"plot-area-" + key} size="small" label={areaName(i)}
        pressed={region() === key} onPressedChange={() => region.set(key)} />)}
      <Text style={{ ...ink(), flexGrow: 1 }}>{t("海湾园区 · 模拟班次", "Bay Park · Simulated shifts")}</Text>
      <Button testID="plot-explore-reset" size="small" appearance="secondary" label={t("重置视图", "Reset")}
        onPress={() => batch(() => {
          region.set("hub"); selected.set("06/11"); rescale(null); hidden.set([]); stacked.set(true); areaCursor.set(null);
        })} />
    </View>
    <View style={pair()}>
      <Card title={t("班次产量", "Shift output")} detail={legend()}
        narrow={narrow()} grow={2.6}>
        {/* @demo */}
        <View style={row}>
          {series().map(item => <View style={{ flexDirection: "row", gap: 4, alignItems: "center" }}>
            <View accessibilityElementsHidden style={{ width: 10, height: item.kind === "bar" ? 10 : 3, borderRadius: 2,
              backgroundColor: hidden().includes(item.key) ? token("border") : item.color }} />
            <Toggle label={item.label} testID={"plot-legend-" + item.key} size="small"
            pressed={!hidden().includes(item.key)}
            disabled={!hidden().includes(item.key) && hidden().length === series().length - 1}
            onPressedChange={() => toggle(item.key)} /></View>)}
          <Toggle label={t("堆叠", "Stack")} testID="plot-stack" size="small" pressed={stacked()} disabled={bars() < 2}
            onPressedChange={stacked.set} />
        </View>
        <ComboPlot testID="plot-combo" summary={t("产量与线速", "Output and line speed")} height={180}
          data={visible()} series={series()} hidden={hidden()} cursor={cursor()} onCursorChange={cursor.set}
          bands={[{ from: 45, to: 50, axis: "right", color: token("chart-2") }]}
          selected={selected()} onSelect={select} interval={interval()} onBrush={brush} />
        {props.footer?.("ComboPlot")}
      </Card>
      <Card title={t("一次合格率", "First pass yield")} detail={t("目标 90%", "Target 90%")} narrow={narrow()}>
        {/* @demo */}
        <GaugePlot testID="plot-gauge" summary={t("合格率", "Yield")} value={ratio()} target={90} height={160}
          format={n => n.toFixed(1) + "%"} bands={[
            { from: 0, to: 75, color: token("chart-5") }, { from: 75, to: 90, color: token("chart-4") },
            { from: 90, to: 100, color: token("chart-2") },
          ]} />
        <Text testID="plot-volume" style={{ ...ink(), textAlign: "center" }}>
          {regionTitle() + " · " + i18n.formatNumber(total()) + t(" 件", " units")}
        </Text>
        {props.footer?.("GaugePlot")}
      </Card>
    </View>
    <View style={row}>
      <Text testID="plot-brush-count" style={{ ...typography.body, fontWeight: "600", color: token("foreground") }}>
        {(choice() ? choice()!.from + " – " + choice()!.to : t("全部日期", "All dates")) + " · " + included().length + t(" 班", " shifts")}
      </Text>
      <Button testID="plot-brush-zoom" label={t("放大选区", "Zoom selection")} size="small" disabled={!interval()}
        onPress={() => rescale(interval())} />
      <Button testID="plot-brush-reset" label={t("显示全部", "Show all")} size="small" disabled={!choice()}
        appearance="secondary" onPress={() => rescale(null)} />
      <Text testID="plot-crosshair" style={ink()}>{t("定位 ", "Inspect ") + (selectedDay() ?? "—")}</Text>
      <Text style={ink()}>{t("拖动或 Shift + 方向键框选，点击锁定日期", "Drag or Shift + arrows to brush. Click to pin a date.")}</Text>
    </View>
    <View style={pair()}>
      <Card title={t("线速分布", "Speed distribution")} detail={t("箱线图 · 每班 9 次采样", "Box plot · 9 samples per shift")} narrow={narrow()}>
        {/* @demo */}
        <BoxPlot testID="plot-box" summary={t("线速五数概括", "Speed distribution")} height={164}
          data={boxes()} cursor={cursor()} onCursorChange={cursor.set} selected={selected()} onSelect={select}
          interval={interval()} onBrush={brush} />
        {props.footer?.("BoxPlot")}
      </Card>
      <Card title={t("班次首尾", "Open and close")} detail={t("线速 K 线 · 空心上升，实心下降", "Speed OHLC · Hollow rising, filled falling")} narrow={narrow()}>
        {/* @demo */}
        <CandlestickPlot testID="plot-candles" summary={t("开高低收", "Open, high, low and close")} height={164}
          data={candles()} cursor={cursor()} onCursorChange={cursor.set} selected={selected()} onSelect={select}
          interval={interval()} onBrush={brush} />
        {props.footer?.("CandlestickPlot")}
      </Card>
    </View>
    <View style={pair()}>
      <Card title={t("区域协作", "Material flow")} detail={t("箭头表示配送方向", "Arrows show route direction")} narrow={narrow()}>
        {/* @demo */}
        <NetworkPlot testID="plot-network" summary={t("配送关系，选择区域", "Routes. Select a zone.")} directed
          nodes={nodes()} edges={routes} cursor={areaCursor()} onCursorChange={areaCursor.set}
          selected={region()} onSelect={region.set} describe={node => node.label + t(" · 合格 ", " · Accepted ") + node.value} />
        {props.footer?.("NetworkPlot")}
      </Card>
      <Card title={t("园区分布", "Zone map")} detail={t("虚构地理边界 · 深色代表更多合格件", "Fictional boundaries · Darker indicates higher output")} narrow={narrow()}>
        {/* @demo */}
        <RegionMap testID="plot-map" summary={t("合格件分布，选择区域", "Accepted units. Select a zone.")}
          regions={regions()} cursor={areaCursor()} onCursorChange={areaCursor.set}
          selected={region()} onSelect={region.set} describe={area => area.label + t(" · 合格 ", " · Accepted ") + area.value} />
        {props.footer?.("RegionMap")}
      </Card>
    </View>
    <View style={pair()}>
      <Card title={t("线速与产量", "Speed and output")} detail={t("横轴 m/min · 纵轴合格件数", "Speed in m/min vs accepted units")}
        narrow={narrow()}>
        {/* @demo */}
        <Plot testID="plot-scatter" summary={t("线速与合格件散点图", "Speed and accepted output scatter plot")}
          data={scatter()} x="speed" y="accepted" xScale={{ type: "linear", domain: [40, 60] }}
          yScale={{ type: "linear", domain: [80, 220] }} accessibilityValue={{ text: readout() }}
          onHoverChange={({ index }) => cursor.set(scatter()[index ?? -1]?.key ?? null)}
          style={{ height: 150, marginLeft: 40, marginTop: 12, marginBottom: 28, marginRight: 14 }}>
          <Grid ticks={4} class="stroke-border" />
          <PlotAxis placement="bottom" ticks={4} labelStyle={axisText()} />
          <PlotAxis placement="left" ticks={4} labelStyle={axisText()} />
          <Dot value="accepted" r={6} hitRadius={24} class="fill-chart-1 stroke-card stroke-1" />
        </Plot>
        <Text testID="plot-scatter-readout" style={ink()}>{readout()}</Text>
        {props.footer?.("Dot")}
      </Card>
      <Card title={t("选区明细", "Selected shifts")} detail={regionTitle() + " · " + included().length + t(" 班", " shifts")} narrow={narrow()}>
        {/* @demo */}
        <DataTable testID="plot-shifts" size="small" accessibilityLabel={t("选区内的生产记录", "Selected production shifts")}
          rows={shifts().map(d => [d.key, String(d.accepted), String(d.pending), String(d.speed)])}
          style={{ height: 158 }} columns={[
            { key: "shift", title: t("日期", "Date"), width: 74, grow: 1 },
            { key: "accepted", title: t("合格", "Accepted"), width: 76, grow: 1, align: "end" },
            { key: "pending", title: t("待复检", "Retest"), width: 64, grow: 1, align: "end" },
            { key: "speed", title: "m/min", width: 64, grow: 1, align: "end" },
          ]} />
        <PlotExport id="plot-export-shifts" columns={["zone", "date", "accepted", "retest", "speed_m_per_min"]}
          rows={shifts().map(d => [region(), "2026-" + d.key.replace("/", "-"), d.accepted, d.pending, d.speed])} />
        {props.footer?.("DataTable")}
      </Card>
    </View>
  </View>;
}
