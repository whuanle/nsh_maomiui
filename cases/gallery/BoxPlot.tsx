import * as css from "./BoxPlot.css.ts";
import { signal } from "nsh";
import { Switch, Text, View, useI18n } from "maomi-ui";
import { type PlotInterval, BoxPlot, boxSummary } from "maomi-ui-plot";
import { ExampleCard, ExampleList, type ExampleProps } from "./ExampleCard";

export function BoxPlotExample(props: ExampleProps = {}) {
  const i18n = useI18n();
  const t = (zh: string, en: string) => i18n.locale().startsWith("zh") ? zh : en;
  const showOutliers = signal(true);
  const selected = signal("B");
  const routes = [
    [18, 19, 21, 23, 24, 26, 29, 31, 33],
    [20, 22, 22, 25, 28, 29, 30, 32, 54],
    [24, 26, 29, 31, 32, 34, 36, 38, 41],
    [15, 16, 17, 18, 21, 23, 24, 26, 45],
  ].map((samples, i) => {
    const key = "ABCD"[i];
    return { key, label: key, ...boxSummary(samples)! };
  });
  const span = signal<PlotInterval | null>({from:"B",to:"C"});
  const spread = (row: typeof routes[number]) => row.q3 - row.q1;
  const ranked = [...routes].sort((a,b) => spread(b) - spread(a));
  return (
    <ExampleList testID="demo-BoxPlot">
      <ExampleCard title={["配送用时分布 · 四条路线", "Delivery times across four routes"]}>
        {/* @demo */}
        <View style={css.sample}>
          <Switch testID="box-outliers" checked={showOutliers()} onChange={showOutliers.set}
            label={t("显示离群点", "Show outliers")} />
          <BoxPlot testID="delivery-box" height={218} selected={selected()} onSelect={selected.set}
            data={routes.map(row => ({ ...row, outliers: showOutliers() ? row.outliers : [] }))}
            summary={t("按路线查看配送用时，单位为分钟", "Delivery time in minutes by route")} />
          <Text style={css.note()}>{t("从左到右依次为下须、下四分位数、中位数、上四分位数、上须，单位为分钟。",
            "Readout in minutes from left to right · Lower whisker, Q1, median, Q3, upper whisker.")}</Text>
        </View>
        {props.footer?.("BoxPlot")}
      </ExampleCard>
      <ExampleCard title={["五数概括与偏态分布", "Compare symmetric and skewed quartiles"]}>
        {/* @demo */}
        <View style={css.sample}>
          <BoxPlot testID="BoxQuartile" summary={t("五数概括与偏态分布", "Compare symmetric and skewed quartiles")}
            data={[
              {key:"A",label:"A",low:12,q1:18,median:25,q3:32,high:38},
              {key:"B",label:"B",low:13,q1:16,median:19,q3:31,high:54},
              {key:"C",label:"C",low:6,q1:17,median:34,q3:39,high:43},
            ]} selected="B" />
        </View>
        {props.footer?.("BoxQuartile")}
      </ExampleCard>
      <ExampleCard title={["框选路线比较中位数", "Brush routes to compare medians"]}>
        {/* @demo */}
        <View style={css.sample}>
          <BoxPlot testID="BoxRange" summary={t("框选路线比较中位数", "Brush routes to compare medians")}
            data={routes} interval={span()} onBrush={span.set} />
          <Text>{routes.filter(row => !span() || row.key >= span()!.from && row.key <= span()!.to)
            .map(row => row.label + " · " + row.median + " min").join("   /   ")}</Text>
        </View>
        {props.footer?.("BoxRange")}
      </ExampleCard>
      <ExampleCard title={["按四分位距排序", "Sort by interquartile range"]}>
        {/* @demo */}
        <View style={css.sample}>
          <BoxPlot testID="BoxIqr" summary={t("按四分位距排序", "Sort by interquartile range")}
            data={ranked}
            formatTooltip={(_,i,detail) => detail + " · IQR " + spread(ranked[i])} />
        </View>
        {props.footer?.("BoxIqr")}
      </ExampleCard>
    </ExampleList>
  );
}
