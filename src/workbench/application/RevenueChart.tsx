import { computed } from "nsh";
import { Bar, Line, Plot, PlotAxis } from "../../extensions/plot";
import { useLayoutWidth } from "../../framework/ui/layout/layout";
import { useI18n } from "../../framework/ui/design/i18n";
import { typography, useTheme } from "../../framework/ui/design/theme";

interface RevenueChartProps {
  testID: string;
  period: string;
  points: { label: string; revenue: number }[];
  bars?: boolean;
}

export function RevenueChart(props: RevenueChartProps) {
  const i18n = useI18n();
  const theme = useTheme();
  const plot = useLayoutWidth();
  const ticks = computed(() => {
    const last = props.points.length - 1;
    if (last < 1) return last === 0 ? [0] : [];
    // Range labels such as “11-22 – 11-26” take more room than a single date.
    const spacing = props.points.some(point => point.label.length > 5) ? 96 : 46;
    const step = Math.max(1, Math.ceil((props.bars ? last + 1 : last) * spacing / Math.max(1, plot.width())));
    const intervals = Math.max(1, Math.floor(last / step));
    return Array.from({ length: intervals + 1 }, (_, i) => Math.round(i * last / intervals));
  });
  // NSH caches axis labels when the ticks are unchanged. Give it a new formatter
  // for a new series, including refreshes and periods with the same row count.
  const formatLabel = computed(() => {
    const points = props.points;
    return (value: number) => points[value]?.label ?? "";
  });
  const summary = computed(() => i18n.t("revenue.summary", {
    period: props.period,
    values: props.points.map(({ label, revenue }) =>
      i18n.t("revenue.point", { label, value: i18n.formatNumber(revenue) })).join(i18n.t("revenue.separator")),
  }));

  return (
    <Plot testID={props.testID}
      onLayout={plot.onLayout}
      data={props.points}
      x="label" y="revenue"
      xScale={props.bars ? { type: "band", paddingInner: 0.24, paddingOuter: 0.12 } : { type: "point" }}
      yScale={{ type: "linear" }}
      summary={summary()}
      tooltipPlacement="top"
      style={{
        flex: 1, marginLeft: 58, marginRight: props.bars ? 8 : 46, marginTop: 12, marginBottom: 28,
        backgroundColor: theme.tokens.base,
      }}
    >
      <PlotAxis placement="bottom"
        labelStyle={{ ...typography.caption, color: theme.tokens.textSecondary, paddingTop: 8 }}
        tickValues={ticks()}
        format={formatLabel()}
      />
      <PlotAxis placement="left" ticks={4}
        labelStyle={{ ...typography.caption, color: theme.tokens.textSecondary, paddingRight: 8 }}
        format={(value) => i18n.formatNumber(value)}
      />
      {props.bars
        ? <Bar value="revenue" cornerRadii={5} class="fill-chart-1" />
        : <Line y="revenue" dot curve="linear" class="stroke-primary stroke-2" />}
    </Plot>
  );
}
