import { typography, useComponentStyles, useI18n, useTheme, withComponentStyles } from "maomi-ui";
import {
  Arc as NativeArc,
  Area as NativeArea,
  Bar as NativeBar,
  Cell as NativeCell,
  Dot as NativeDot,
  Grid as NativeGrid,
  Line as NativeLine,
  Pie as NativePie,
  PlotAppearScope as NativePlotAppearScope,
  PlotAxis as NativePlotAxis,
  PlotLabel as NativePlotLabel,
  RadialGrid as NativeRadialGrid,
  RadialLine as NativeRadialLine,
  Rule as NativeRule,
  Sankey as NativeSankey,
  Treemap as NativeTreemap,
} from "nsh/base/plot";
import { computed, split, Text, View } from "nsh";
import { Plot as BasePlot, type PlotProps as BasePlotProps } from "nsh/base/plot";

export const Arc = withComponentStyles("Arc", NativeArc);
export const Area = withComponentStyles("Area", NativeArea, "backgroundClass", "hoverDotClass");
export const Bar = withComponentStyles("Bar", NativeBar, "labelClass", "backgroundClass");
export const Cell = withComponentStyles("Cell", NativeCell, "labelClass", "hoverCellClass");
export const Dot = withComponentStyles("Dot", NativeDot, "hoverDotClass");
export const Grid = withComponentStyles("PlotGrid", NativeGrid);
export const Line = withComponentStyles("Line", NativeLine, "dotClass", "hoverDotClass");
export const Pie = withComponentStyles("Pie", NativePie, "sliceClass", "labelClass", "labelLineClass");
export const PlotAppearScope = withComponentStyles("PlotAppearScope", NativePlotAppearScope);
export const PlotAxis = withComponentStyles("PlotAxis", NativePlotAxis, "labelClass", "tickClass", "lineClass");
export const PlotLabel = withComponentStyles("PlotLabel", NativePlotLabel);
export const RadialGrid = withComponentStyles("RadialGrid", NativeRadialGrid);
export const RadialLine = withComponentStyles("RadialLine", NativeRadialLine,
  "dotClass", "backgroundClass", "hoverDotClass");
export const Rule = withComponentStyles("Rule", NativeRule);
export const Sankey = withComponentStyles("Sankey", NativeSankey,
  "nodeClass", "linkClass", "linkBackgroundClass", "nodeLabelClass", "valueLabelClass");
export const Treemap = withComponentStyles("Treemap", NativeTreemap,
  "leafClass", "groupClass", "labelClass", "valueLabelClass", "groupLabelClass", "hoverClass");
export type {
  ArcProps, AreaProps, BarProps, CellProps, DotProps, GridProps, LineProps, PieProps,
  PlotAccessibilityValue, PlotAppearScopeProps, PlotAxisProps, PlotLabelProps, PlotMotion,
  PlotText, RadialGridProps, RadialLineProps, RuleProps, SankeyProps, TreemapProps,
  Scale, ColorScale, LinearScale, OrdinalScale, RadiusScale, SankeyLink,
} from "nsh/base/plot";

export interface PlotProps<T> extends Omit<BasePlotProps<T>, "accessibilityLabel"> {
  variant?: "plain" | "filled" | "outlined";
  statusClass?: string;
  statusLabelClass?: string;
  summary: string;
  loading?: boolean;
  loadingLabel?: string;
  emptyLabel?: string;
}

export function Plot<T>(source: PlotProps<T>) {
  const props = useComponentStyles("Plot", source, "statusClass", "statusLabelClass", "crossLineClass", "dotClass");
  const theme = useTheme();
  const i18n = useI18n();
  const [options, native] = split(props, [
    "summary", "loading", "loadingLabel", "emptyLabel", "motion", "children", "class",
    "variant", "statusClass", "statusLabelClass",
  ] as const);
  const surface = (extra?: string) => [
    options.variant === "filled" ? "bg-secondary rounded-lg" :
      options.variant === "outlined" ? "border border-border rounded-lg" : "",
    options.class, extra,
  ].filter(Boolean).join(" ");
  // Same-state updates keep the native axes, marks and keyboard focus.
  const status = computed(() => options.loading ? "loading" : native.data.length ? "ready" : "empty");
  const label = () => status() === "loading"
    ? options.loadingLabel ?? i18n.t("common.loading")
    : options.emptyLabel ?? i18n.t("plot.empty");
  return () => status() === "ready" ? (
    <BasePlot {...native} class={surface()} accessibilityLabel={options.summary}
      motion={theme.motion === "reduced" ? null : options.motion}>
      {options.children}
    </BasePlot>
  ) : (
    <View testID={native.testID} accessible role={status() === "loading" ? "progressbar" : "summary"}
      accessibilityLabel={label()} accessibilityState={{ busy: status() === "loading" }}
      accessibilityLiveRegion="polite" class={surface(options.statusClass)} classList={native.classList}
      style={[native.style, { alignItems: "center", justifyContent: "center" }]}>
      <Text class={"text-muted-foreground " + (options.statusLabelClass ?? "")} style={typography.body}>{label()}</Text>
    </View>
  );
}
