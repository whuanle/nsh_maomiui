import { computed, signal, Text, token, View } from "nsh";
import { defineStyledComponent, Slider, type TailwindProps, typography, useI18n, useLayoutWidth, useTheme } from "maomi-ui";
import { Area, Bar, Grid, Line, Plot, PlotAxis } from "./marks";
import { nearestPlotSample, plotViewport, splitPlotRuns, type PlotRange, type PlotSample } from "./series";

interface PlotPanelProps extends TailwindProps { testID?: string }

export interface PlotMetricProps extends PlotPanelProps {
  label: string;
  value: string;
  detail?: string;
  alert?: boolean;
}

export const PlotMetric = defineStyledComponent<PlotMetricProps>("plot.Metric", [], props => {
  const theme = useTheme();
  return (
    <View testID={props.testID} class={props.class} classList={props.classList}
      accessible role="summary" accessibilityLabel={[props.label, props.value, props.detail].filter(Boolean).join(" · ")}
      style={{ flexGrow: 1, flexBasis: 166, gap: 4, padding: theme.metrics.panel, backgroundColor: theme.tokens.base,
        borderRadius: 10, borderWidth: 1, borderColor: props.alert ? theme.tokens.danger : theme.tokens.border }}>
      <Text style={{ ...typography.body, color: theme.tokens.textSecondary }}>{props.label}</Text>
      <Text style={{ fontSize: 23, fontWeight: "700", color: props.alert ? theme.tokens.danger : theme.tokens.text }}>{props.value}</Text>
      {props.detail ? <Text style={{ ...typography.caption, color: theme.tokens.textSecondary }}>{props.detail}</Text> : null}
    </View>
  );
});

function Readout(props: { text: string }) {
  const theme = useTheme();
  return <Text style={{ ...typography.caption, padding: 6, borderRadius: 4, backgroundColor: theme.tokens.text,
    color: theme.tokens.base }}>{props.text}</Text>;
}

export interface TrendDatum { key: string; label: string; value: number; comparison?: number }

export interface TrendPlotProps extends PlotPanelProps {
  summary: string;
  data: TrendDatum[];
  height?: number;
  selected?: string;
  onSelect?: (key: string) => void;
  describe?: (point: TrendDatum) => string;
  /** Draw comparison values on their own right-hand scale. */
  dualAxis?: boolean;
}

/** Controlled selection. Only a deliberate activation emits an intent, never a data refresh or hover. */
export const TrendPlot = defineStyledComponent<TrendPlotProps>("plot.Trend", [], props => {
  const theme = useTheme();
  const i18n = useI18n();
  const layout = useLayoutWidth();
  const active = signal<number | null>(null);
  const details = computed(() => {
    const point = props.data[active() ?? -1];
    return point ? props.describe?.(point) ?? point.label + " · " + i18n.formatNumber(point.value) : "";
  });
  const labels = computed(() => {
    const rows = props.data;
    return (n: number) => rows[n]?.label ?? "";
  });
  const ticks = computed(() => {
    const step = Math.max(1, Math.ceil(props.data.length * 52 / Math.max(1, layout.width())));
    return props.data.map((_, i) => i).filter(i => i % step === 0);
  });
  const axis = () => ({ ...typography.caption, color: theme.tokens.textSecondary, padding: 5 });
  const barColor = computed(() => {
    const selected = props.selected;
    return (row: TrendDatum) => row.key === selected ? "active" : "normal";
  });
  const select = (index: number) => {
    const row = props.data[index];
    if (row && row.key !== props.selected) props.onSelect?.(row.key);
  };
  return (
    <View style={{ marginLeft: 52, marginRight: props.dualAxis ? 48 : 12, marginTop: 10, marginBottom: 22 }}
      onPress={e => select(e.clickCount === 0 ? active() ?? -1 :
        Math.floor(e.position.x / Math.max(1, layout.width()) * props.data.length))}>
      <Plot testID={props.testID} class={props.class} classList={props.classList} summary={props.summary}
        data={props.data} x="label" y="value" xScale={{ type: "band", paddingInner: 0.32, paddingOuter: 0.16 }}
        onLayout={layout.onLayout} style={{ height: props.height ?? 170 }} onHoverChange={({ index }) => active.set(index)}
        colorScale={{ type: "ordinal", domain: ["normal", "active"], range: [token("chart-1"), token("chart-3")] }}
        accessibilityValue={details() ? { text: details() } : null} tooltipContent={<Readout text={details()} />}>
        <Grid ticks={4} class="stroke-border" />
        <PlotAxis placement="left" ticks={4} labelStyle={axis()} />
        <PlotAxis placement="bottom" tickValues={ticks()} format={labels()} labelStyle={axis()} />
        {props.dualAxis ? <PlotAxis placement="right" scale="y2" ticks={4} labelStyle={axis()} /> : null}
        <Bar value="value" cornerRadii={4} inactiveOpacity={0.65}
          color={barColor()} />
        {props.data.some(point => point.comparison !== undefined)
          ? <Line y="comparison" scale={props.dualAxis ? "y2" : "y"} dot curve="linear" class="stroke-chart-2 stroke-2"
              dotClass="size-2 bg-chart-2 border border-card rounded-full" />
          : null}
      </Plot>
    </View>
  );
});

export interface SignalPlotProps extends PlotPanelProps {
  summary: string;
  data: PlotSample[];
  secondary?: PlotSample[];
  hidePrimary?: boolean;
  alarmTimes?: readonly number[];
  range: PlotRange;
  domain?: [number, number];
  limits?: [number, number];
  height?: number;
  formatTime?: (time: number) => string;
  formatValue?: (value: number) => string;
}

/** Independent channel clocks. No smoothing, interpolation of measurements or per-sample motion. */
export const SignalPlot = defineStyledComponent<SignalPlotProps>("plot.Signal", [], props => {
  const theme = useTheme();
  const active = signal<number | null>(null);
  const layout = useLayoutWidth();
  // Keep epoch-scale values out of the renderer's single-precision coordinates.
  const offset = () => props.range.from;
  const span = () => Math.max(1, props.range.to - offset());
  const x = computed(() => {
    const base = offset();
    return (point: PlotSample) => point.time - base;
  });
  const time = (t: number) => props.formatTime?.(t) ?? String(t);
  const format = computed(() => {
    const base = offset(), formatter = props.formatTime;
    return (n: number) => formatter?.(n + base) ?? String(n + base);
  });
  const visible = () => props.hidePrimary ? props.secondary ?? [] : props.data;
  const markers = computed(() => (props.alarmTimes ?? []).filter(t => t >= offset() && t <= props.range.to).map(t => t - offset()));
  const primary = computed(() => props.hidePrimary ? [] : splitPlotRuns(props.data));
  const secondary = computed(() => splitPlotRuns(props.secondary ?? []));
  const details = computed(() => {
    const row = visible()[active() ?? -1];
    if (!row) return "";
    const value = (point: PlotSample) => props.formatValue?.(point.value) ?? point.value.toFixed(1);
    const main = time(row.time) + " · " + value(row);
    if (props.hidePrimary || !props.secondary) return main;
    const other = nearestPlotSample(props.secondary, row.time);
    const suffix = other && other.time !== row.time ? " (" + time(other.time) + ")" : "";
    return main + " / " + (other ? value(other) + suffix : "—");
  });
  const axis = () => ({ ...typography.caption, color: theme.tokens.textSecondary, padding: 4 });
  return (
    <Plot testID={props.testID} class={props.class} classList={props.classList} data={visible()} x={x()} y="value"
      xScale={{ type: "linear", domain: [0, span()] }} yScale={{ type: "linear", domain: props.domain }}
      onLayout={layout.onLayout} style={{ height: props.height ?? 164, marginLeft: 40, marginRight: 36, marginTop: 8, marginBottom: 24 }}
      summary={props.summary} accessibilityValue={details() ? { text: details() } : null}
      crossLineClass="w-px bg-foreground" dotClass="size-2 bg-foreground rounded-full"
      onHoverChange={({ index }) => active.set(index)} tooltipContent={<Readout text={details()} />}>
      <Grid ticks={4} class="stroke-border" />
      {!props.hidePrimary && markers().length ? <Grid x={markers()} class="stroke-destructive" style={{ strokeDasharray: "2 4" }} /> : null}
      {!props.hidePrimary && props.limits ? <Grid y={props.limits} class="stroke-destructive" style={{ strokeDasharray: "4 4" }} /> : null}
      <PlotAxis placement="left" ticks={4} labelStyle={axis()} />
      <PlotAxis placement="bottom" ticks={Math.max(1, Math.floor(layout.width() / 135))} format={format()} labelStyle={axis()} />
      {Array.from({ length: primary().length }, (_, i) => (
        <>
          <Area data={primary()[i]} x={x()} y1="value" y0={0} curve="linear" class="fill-chart-1/10" hoverDotClass="hidden" />
          <Line data={primary()[i]} x={x()} y="value" curve="linear" class="stroke-chart-1 stroke-2"
            dot={primary()[i]?.length === 1} dotClass="size-1 bg-chart-1 rounded-full" />
        </>
      ))}
      {Array.from({ length: secondary().length }, (_, i) => (
        <Line data={secondary()[i]} x={x()} y="value" curve="linear" class="stroke-chart-2 stroke-2"
          dot={secondary()[i]?.length === 1} dotClass="size-1 bg-chart-2 rounded-full" />
      ))}
    </Plot>
  );
});

export interface PlotNavigatorProps extends PlotPanelProps {
  bounds: PlotRange;
  value: PlotRange;
  label: string;
  onChange: (range: PlotRange) => void;
}

/** Drag or use the keyboard to move a controlled viewport through the retained history. */
export const PlotNavigator = defineStyledComponent<PlotNavigatorProps>("plot.Navigator", [], props => {
  const width = () => props.value.to - props.value.from;
  const travel = () => props.bounds.to - props.bounds.from - width();
  return (
    <View class={props.class} classList={props.classList} style={{ flexGrow: 1, minWidth: 128 }}>
      <Slider testID={props.testID} accessibilityLabel={props.label} disabled={travel() <= 0 || width() <= 0}
        min={0} max={1000} step={1} value={travel() > 0 ? Math.round((props.value.from - props.bounds.from) / travel() * 1000) : 0}
        onChange={position => {
          if (typeof position !== "number" || travel() <= 0 || width() <= 0) return;
          const next = plotViewport(props.bounds, width(), props.bounds.from + width() + position / 1000 * travel());
          if (next.from !== props.value.from || next.to !== props.value.to) props.onChange(next);
        }} />
    </View>
  );
});
