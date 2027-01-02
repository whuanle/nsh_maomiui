import * as css from "./HistogramPlot.css.ts";
import { token, signal } from "nsh";
import { Switch, Text, View, useI18n } from "maomi-ui";
import { histogramBins, HistogramPlot } from "maomi-ui-plot";
import { ExampleCard, ExampleList, type ExampleProps } from "./ExampleCard";

export function HistogramPlotExample(props: ExampleProps = {}) {
  const i18n = useI18n();
  const t = (zh: string, en: string) => i18n.locale().startsWith("zh") ? zh : en;
  const percent = signal(false);
  const dense = signal(false);
  const minutes = [9,13,14,16,17,18,20,21,22,22,24,25,26,28,29,31,32,35,38,39,42,51,60];
  const bin = signal<string | null>(null);
  const groups = histogramBins(minutes,{domain:[0,60],bins:6});
  const chosen = signal(groups[2].key);
  const bucket = () => groups.find(b => b.key === chosen())!;
  return (
    <ExampleList testID="demo-HistogramPlot">
      <ExampleCard title={["配送时间的分布", "Distribution of delivery times"]}>
        {/* @demo */}
        <View style={css.sample}>
          <View style={css.row}>
            <Switch testID="bins-fine" label={t("每 5 分钟一组", "Five-minute bins")} checked={dense()} onChange={dense.set} />
            <Switch testID="bins-percent" label={t("显示百分比", "Show percentages")} checked={percent()} onChange={percent.set} />
          </View>
          <HistogramPlot testID="delivery-hist" data={minutes} domain={[0,60]} bins={dense() ? 12 : 6}
            frequency={percent() ? "percent" : "count"} height={242}
            summary={t("23 单配送时长，单位为分钟", "Delivery times for 23 orders, in minutes")} />
          <Text style={css.note()}>{t("区间包含左端点。最后一组也包含 60 分钟。", "Each bin includes its lower bound. The final bin also includes 60 minutes.")}</Text>
        </View>
        {props.footer?.("HistogramPlot")}
      </ExampleCard>
      <ExampleCard title={["正负误差的固定分箱", "Fixed bins for signed errors"]}>
        {/* @demo */}
        <View style={css.sample}>
          <HistogramPlot testID="HistogramSigned" summary={t("正负误差的固定分箱", "Fixed bins for signed errors")}
            data={[-4,-3.5,-2,-2,-1,-1,0,0,0,0,1,1,2,3,4]} bins={8} domain={[-4,4]} selected="0" />
        </View>
        {props.footer?.("HistogramSigned")}
      </ExampleCard>
      <ExampleCard title={["同一量程对照两批样本", "Compare batches on identical intervals"]}>
        {/* @demo */}
        <View style={css.sample}>
          <HistogramPlot testID="HistogramCohort" summary={t("同一量程对照两批样本", "Compare batches on identical intervals")}
            height={154} data={minutes} domain={[0,60]} bins={6} frequency="percent" cursor={bin()} onCursorChange={bin.set} />
          <HistogramPlot height={154} data={minutes.map(v => v*.8)} summary={t("优化后","After")}
            color={token("chart-2")} domain={[0,60]} bins={6} frequency="percent" cursor={bin()} onCursorChange={bin.set} />
        </View>
        {props.footer?.("HistogramCohort")}
      </ExampleCard>
      <ExampleCard title={["点击分箱查看原始样本", "Select a bin to inspect its samples"]}>
        {/* @demo */}
        <View style={css.sample}>
          <HistogramPlot testID="HistogramFilter" summary={t("点击分箱查看原始样本", "Select a bin to inspect its samples")}
            data={minutes} domain={[0,60]} bins={6} selected={chosen()} onSelect={chosen.set} />
          <Text>{minutes.filter(n => n >= bucket().from && (n < bucket().to || n === 60 && bucket().to === 60)).join(" · ")} min</Text>
        </View>
        {props.footer?.("HistogramFilter")}
      </ExampleCard>
    </ExampleList>
  );
}
