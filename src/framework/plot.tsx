import { computed, split, Text, View } from "nsh";
import { Plot as BasePlot, type PlotProps as BasePlotProps } from "nsh/base/plot";
import { useI18n } from "./i18n";
import { typography, useTheme } from "./theme";

export {
  Arc, Area, Bar, Cell, Dot, Grid, Line, Pie, PlotAppearScope, PlotAxis, PlotLabel,
  RadialGrid, RadialLine, Rule, Sankey, Treemap,
} from "nsh/base/plot";
export type {
  ArcProps, AreaProps, BarProps, CellProps, DotProps, GridProps, LineProps, PieProps,
  PlotAccessibilityValue, PlotAppearScopeProps, PlotAxisProps, PlotLabelProps, PlotMotion,
  PlotText, RadialGridProps, RadialLineProps, RuleProps, SankeyProps, TreemapProps,
  Scale, ColorScale, LinearScale, OrdinalScale, RadiusScale, SankeyLink,
} from "nsh/base/plot";

export interface PlotProps<T> extends Omit<BasePlotProps<T>, "accessibilityLabel"> {
  summary: string;
  loading?: boolean;
  loadingLabel?: string;
  emptyLabel?: string;
}

export function Plot<T>(props: PlotProps<T>) {
  const theme = useTheme();
  const i18n = useI18n();
  const [options, native] = split(props, [
    "summary", "loading", "loadingLabel", "emptyLabel", "motion", "children",
  ] as const);
  // Same-state updates keep the native axes, marks and keyboard focus.
  const status = computed(() => options.loading ? "loading" : native.data.length ? "ready" : "empty");
  const label = () => status() === "loading"
    ? options.loadingLabel ?? i18n.t("common.loading")
    : options.emptyLabel ?? i18n.t("plot.empty");
  return () => status() === "ready" ? (
    <BasePlot {...native} accessibilityLabel={options.summary}
      motion={theme.motion === "reduced" ? null : options.motion}>
      {options.children}
    </BasePlot>
  ) : (
    <View testID={native.testID} accessible role={status() === "loading" ? "progressbar" : "summary"}
      accessibilityLabel={label()} accessibilityState={{ busy: status() === "loading" }}
      accessibilityLiveRegion="polite" class={native.class}
      style={[native.style, { alignItems: "center", justifyContent: "center" }]}>
      <Text style={{ ...typography.body, color: theme.tokens.textSecondary }}>{label()}</Text>
    </View>
  );
}
