import { computed, signal, Text, token, View, type JSX } from "nsh";
import { Button, Toggle, typography, useI18n, useLayoutWidth, useTheme } from "maomi-ui";
import {
  Arc, Area, Bar, Cell, Dot, Grid, Line, Pie, Plot, PlotAppearScope, PlotAxis, PlotLabel,
  RadialGrid, RadialLine, Rule, Sankey, Treemap,
} from "maomi-ui-plot";

const row = { flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: 8 } as const;
const columns = ["A", "B", "C", "D", "E", "F"];
const shifts = ["01", "02", "03", "04"];
const fills = ["fill-chart-1", "fill-chart-2", "fill-chart-3", "fill-chart-4", "fill-chart-5", "fill-muted-foreground"];
const caption = () => ({ ...typography.caption, color: token("muted-foreground") });
const label = () => ({ ...caption(), padding: 4 });

function Card(props: { title: string; marks: string; children?: JSX.Element; narrow: boolean }) {
  const theme = useTheme();
  return (
    <View style={{ flexBasis: props.narrow ? "100%" : "48%", flexGrow: 1, minWidth: 0, padding: theme.metrics.panel,
      gap: 6, backgroundColor: token("card"), borderColor: token("border"), borderWidth: 1, borderRadius: 12 }}>
      <Text style={{ ...typography.subtitle, fontWeight: "600", color: token("foreground") }}>{props.title}</Text>
      <Text style={caption()}>{props.marks}</Text>
      {props.children}
    </View>
  );
}

/** One production sample, six live compositions. All marks use public package entry points. */
export function PlotMarks(props: { footer?: (name: string) => JSX.Element } = {}) {
  const layout = useLayoutWidth();
  const i18n = useI18n();
  const t = (zh: string, en: string) => i18n.locale().startsWith("zh") ? zh : en;
  const narrow = () => layout.width() < 720;
  const second = signal(false);
  const empty = signal(false);
  const loading = signal(false);
  const generation = signal(0);
  const status = signal<string | null>(null);
  const data = computed(() => empty() ? [] : (second() ? [82, 57, 71, 64, 95, 75] : [60, 78, 52, 92, 65, 74])
    .map((value, i) => ({ name: columns[i], value, plan: [68, 68, 62, 77, 82, 66][i] })));
  const total = computed(() => data().reduce((sum, item) => sum + item.value, 0));
  const peak = computed(() => data().reduce((max, item, i, all) => item.value > all[max].value ? i : max, 0));
  const flow = computed(() => {
    const all = data();
    if (!all.length) return [];
    const first = all.slice(0, 3).reduce((sum, item) => sum + item.value, 0);
    const recheck = second() ? 42 : 63;
    return [
      { name: "A – C", value: first }, { name: "D – F", value: total() - first },
      { name: t("质检", "QA"), value: total() },
      { name: t("入库", "Stock"), value: total() - recheck }, { name: t("复检", "Review"), value: recheck },
    ];
  });
  const cells = computed(() => data().flatMap((item, i) => {
    // Partition each line's daily output across four shifts, preserving whole units.
    let remaining = item.value;
    return shifts.map((shift, j) => {
      const value = j === 3 ? remaining : Math.floor(item.value * [0.12, 0.31, 0.37, 0.20][(i + j) % 4]);
      remaining -= value;
      return { line: item.name, shift, name: item.name + " · " + shift, value };
    });
  }));
  const observe = (rows: { name: string; value: number }[], index: number | null) => {
    const point = rows[index ?? -1];
    status.set(point ? point.name + "   ·   " + point.value + t(" 件", " units") : null);
  };
  const reset = () => {
    loading.set(false);
    empty.set(false);
    second.set(false);
    status.set(null);
    generation.set(generation() + 1);
  };
  const chart = {
    get loading() { return loading(); },
    get emptyLabel() { return t("无生产记录", "No production records"); },
    get loadingLabel() { return t("正在读取记录", "Fetching records"); },
    get appearGeneration() { return generation(); },
    get onHoverChange() { return ({ index }: { index: number | null }) => observe(data(), index); },
    motion: { appear: { duration: 360 }, update: { duration: 220 } },
    style: { height: 164, marginVertical: 6 },
  };
  const band = { type: "band", paddingInner: 0.1, paddingOuter: 0.05 } as const;
  const size = { height: 136, marginTop: 12, marginLeft: 32, marginBottom: 28, marginRight: 6 };
  const legend = () => t("悬停或用方向键查看读数", "Hover or use the arrow keys for values");
  return (
    <View testID="plot-marks" onLayout={layout.onLayout} style={{ gap: 12 }}>
      <View style={row}>
        <Toggle size="small" label={t("周一", "Monday")} pressed={!second()} testID="marks-mon"
          onPressedChange={() => { second.set(false); status.set(null); }} />
        <Toggle size="small" label={t("周二", "Tuesday")} pressed={second()} testID="marks-tue"
          onPressedChange={() => { second.set(true); status.set(null); }} />
        <Toggle size="small" label={t("空数据", "Empty")} pressed={empty()} testID="marks-empty"
          onPressedChange={v => { empty.set(v); loading.set(false); status.set(null); }} />
        <Toggle size="small" label={t("加载中", "Loading")} pressed={loading()} testID="marks-loading"
          onPressedChange={v => { loading.set(v); empty.set(false); status.set(null); }} />
        <Button size="small" label={t("重播动效", "Replay")} appearance="secondary" testID="marks-replay"
          disabled={empty() || loading()} onPress={() => generation.set(generation() + 1)} />
        <Button size="small" label={t("重置", "Reset")} testID="marks-reset" onPress={reset} />
      </View>
      <View style={row}>
        <Text style={{ ...typography.subtitle, fontWeight: "600", color: token("foreground") }}>
          {t("当日产量 ", "Daily output ") + (loading() ? "—" : total()) + t(" 件", " units")}
        </Text>
        <Text testID="marks-readout" style={{ ...typography.body, color: token("muted-foreground") }}>{status() ?? legend()}</Text>
      </View>
      <PlotAppearScope id="production">
        <View style={{ ...row, alignItems: "stretch", gap: 12 }}>
          <Card narrow={narrow()} title={t("产线计划与实际产量", "Planned bars vs actual line")} marks="Grid · PlotAxis · Bar · Rule · Area · Line · Dot · PlotLabel">
            {/* @demo */}
            <Plot {...chart} testID="marks-mixed" summary={t("灰柱为计划，蓝线为实际产量", "Plan shown as bars and output as a blue line")}
              data={data()} x="name" y="value" xScale={{ ...band, paddingInner: 0.45, paddingOuter: 0.22 }}
              yScale={{ type: "linear", domain: [0, 120] }} style={size}>
              <Grid y={[0, 30, 60, 90, 120]} class="stroke-border" />
              <PlotAxis placement="left" tickValues={[0, 30, 60, 90, 120]} labelStyle={label()} />
              <PlotAxis placement="bottom" format={n => columns[n]} labelStyle={label()} />
              <Bar value="plan" class="fill-muted-foreground/25" cornerRadii={4} />
              <Rule base="plan" value="value" class="stroke-chart-4 stroke-2" />
              <Area y1="value" y0={0} curve="linear" class="fill-chart-1/10" />
              <Line y="value" curve="linear" class="stroke-chart-1 stroke-2" />
              <Dot value="value" r={4} class="fill-chart-1 stroke-card stroke-1" hitRadius={26} />
              <PlotLabel texts={[{ x: peak(), y: 114, align: "center", text: String(data()[peak()]?.value ?? ""), class: "text-chart-1 font-bold" }]} />
            </Plot>
            {props.footer?.("Line")}
          </Card>
          <Card narrow={narrow()} title={t("各班次产量", "Output by shift")} marks="Cell · PlotAxis">
            {/* @demo */}
            <Plot {...chart} testID="marks-cell" summary={t("四个班次分产线的产量", "Six lines across four shifts")}
              data={cells()} xScale={{ ...band, domain: columns }} yScale={{ ...band, domain: shifts }}
              colorScale={{ type: "sequential", domain: [0, 72], range: [token("muted"), token("chart-2")] }}
              style={size} onHoverChange={({ index }) => observe(cells(), index)}>
              <Cell x="line" y="shift" value="value" cornerRadii={5} label="value" labelStyle={{ ...typography.caption, color: token("foreground") }} inactiveOpacity={0.7} />
              <PlotAxis placement="bottom" format={n => columns[n]} labelStyle={label()} />
              <PlotAxis placement="left" format={n => shifts[n]} labelStyle={label()} />
            </Plot>
            {props.footer?.("Cell")}
          </Card>
          <Card narrow={narrow()} title={t("产量占比", "Output share")} marks="Pie · Arc">
            {/* @demo */}
            <Plot {...chart} testID="marks-pie" data={data()} summary={t("各产线占总产量的比例", "Share by line")}>
              <Arc innerRadius="36%" outerRadius="42%" class="fill-border" />
              <Pie value="value" padAngle={0.045} innerRadius="49%" outerRadius="80%" cornerRadius={4}
                sliceClass={(_, i) => fills[i]} label="name" labelStyle={label()} labelGap={8}
                labelLineClass="stroke-muted-foreground" hoverLift={4} hoverDim={0.5} />
            </Plot>
            {props.footer?.("Pie")}
          </Card>
          <Card narrow={narrow()} title={t("产能对照 · 从 A 起顺时针", "Capacity · clockwise from A")} marks="RadialGrid · RadialLine">
            {/* @demo */}
            <Plot {...chart} testID="marks-radar" data={data()} summary={t("计划与产出六维雷达图", "Plan versus output across six lines")}
              yScale={{ type: "linear", domain: [0, 100] }}>
              <RadialGrid rings={[25, 50, 75, 100]} spokes class="stroke-border" />
              <RadialLine radius="plan" closed class="stroke-muted-foreground" style={{ strokeDasharray: "3 3" }} />
              <RadialLine radius="value" closed dot class="stroke-chart-1 stroke-2 fill-chart-1/15" dotClass="size-2 bg-chart-1 rounded-full" />
            </Plot>
            {props.footer?.("RadialLine")}
          </Card>
          <Card narrow={narrow()} title={t("质检去向", "Quality control")} marks="Sankey">
            {/* @demo */}
            <Plot {...chart} testID="marks-flow" data={flow()} summary={t("两组产线经质检后入库或复检", "Groups go through QA to stock or review")}
              style={{ height: 134, marginHorizontal: 52, marginTop: 36, marginBottom: 6 }}
              onHoverChange={({ index }) => observe(flow(), index)}>
              <Sankey links={[0, 1, 3, 4].map(i => ({
                source: i < 2 ? i : 2, target: i < 2 ? 2 : i, value: flow()[i]?.value ?? 0,
              }))} nodeWidth={12} nodeCornerRadius={4} nodePadding={22}
                nodeClass={(_, i) => fills[i]} linkClass={(_, i) => fills[i < 2 ? i : i + 1] + "/25"}
                nodeLabel="name" valueLabel={(_, value) => String(value)}
                nodeLabelClass="text-foreground" valueLabelClass="text-muted-foreground" />
            </Plot>
            {props.footer?.("Sankey")}
          </Card>
          <Card narrow={narrow()} title={t("产线规模", "Line volume")} marks="Treemap">
            {/* @demo */}
            <Plot {...chart} testID="marks-tree" data={data()} summary={t("按产量分配面积", "Area corresponds to units produced")}>
              <Treemap value="value" cornerRadii={6} paddingInner={4} leafClass={(_, i) => fills[i] + "/25"}
                label="name" valueLabel={(_, value) => String(value)} labelClass="text-foreground font-bold"
                valueLabelClass="text-foreground" labelPlacement="center" inactiveOpacity={0.65} />
            </Plot>
            {props.footer?.("Treemap")}
          </Card>
        </View>
      </PlotAppearScope>
    </View>
  );
}
