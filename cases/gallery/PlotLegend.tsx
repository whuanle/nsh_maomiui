import * as css from "./PlotLegend.css.ts";
import { token, signal } from "nsh";
import { Button, Text, View, useI18n } from "maomi-ui";
import { PlotMetric, PlotLegend, ComboPlot } from "maomi-ui-plot";
import { ExampleCard, ExampleList, type ExampleProps } from "./ExampleCard";

export function PlotLegendExample(props: ExampleProps = {}) {
  const i18n = useI18n();
  const t = (zh: string, en: string) => i18n.locale().startsWith("zh") ? zh : en;
  const hidden = signal<string[]>([]);
  const series = () => [
    { key: "web", label: t("网页", "Web"), kind: "line" as const },
    { key: "app", label: t("客户端", "App"), kind: "area" as const },
  ];
  const days = [47, 68, 52, 73, 39, 59].map((web,i) => ({
    key: String(i), label: "6/" + (i + 10), values: { web, app: [23,35,18,42,27,31][i] },
  }));
  const previous = days.map(d => ({ ...d, values: { web: 88 - d.values.web, app: d.values.app + 15 } }));
  const off = signal<string[]>([]);
  const muted = signal<string[]>([]);
  const colors = () => series().map((s,i) => ({...s,color:i ? token("chart-3") : token("chart-5")}));
  const initial = signal(["app"]);
  return (
    <ExampleList testID="demo-PlotLegend">
      <ExampleCard title={["一个图例控制两组趋势", "Use one legend for two charts"]}>
        {/* @demo */}
        <View style={css.sample}>
          <PlotLegend testID="traffic-legend" series={series()} hidden={hidden()} onHiddenChange={hidden.set} />
          <Text style={css.readout()}>{t("本周访问量", "This week")}</Text>
          <ComboPlot testID="traffic-now" height={152} series={series()} data={days} hidden={hidden()}
            summary={t("切换图例筛选两张图，至少保留一组", "Toggle either series for both charts. Keep one visible.")} />
          <Text style={css.readout()}>{t("上周同期", "Previous week")}</Text>
          <ComboPlot testID="traffic-before" height={152} series={series()} data={previous} hidden={hidden()}
            summary={t("上周相同星期的访问量", "Visits on the same weekdays last week")} />
        </View>
        {props.footer?.("PlotLegend")}
      </ExampleCard>
      <ExampleCard title={["用图例重算合计", "Recalculate totals after filtering"]}>
        {/* @demo */}
        <View style={css.sample}>
          <PlotLegend series={series()} hidden={off()} onHiddenChange={off.set} />
          <PlotMetric label={t("当前渠道访问量","Visits across visible channels")} value={String(days.reduce((sum,d) =>
            sum + (off().includes("web") ? 0 : d.values.web) + (off().includes("app") ? 0 : d.values.app),0))} />
        </View>
        {props.footer?.("LegendTotal")}
      </ExampleCard>
      <ExampleCard title={["自定义图例与系列色", "Match legend swatches to custom series colors"]}>
        {/* @demo */}
        <View style={css.sample}>
          <PlotLegend series={colors()} hidden={muted()} onHiddenChange={muted.set} />
          <ComboPlot summary={t("自定义图例与系列色", "Match legend swatches to custom series colors")} data={days} series={colors()} hidden={muted()} />
        </View>
        {props.footer?.("LegendColors")}
      </ExampleCard>
      <ExampleCard title={["预设筛选与一键恢复", "Start filtered and restore all series"]}>
        {/* @demo */}
        <View style={css.sample}>
          <PlotLegend series={series()} hidden={initial()} onHiddenChange={initial.set} />
          <Button label={t("恢复全部渠道","Restore channels")} size="small" onPress={() => initial.set([])} disabled={!initial().length} />
          <ComboPlot summary={t("预设筛选与一键恢复", "Start filtered and restore all series")} series={series()} data={previous} hidden={initial()} />
        </View>
        {props.footer?.("LegendPreset")}
      </ExampleCard>
    </ExampleList>
  );
}
