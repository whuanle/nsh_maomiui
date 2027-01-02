import * as css from "./BidirectionalBarPlot.css.ts";
import { token, signal } from "nsh";
import { Switch, View, useI18n } from "maomi-ui";
import { BidirectionalBarPlot } from "maomi-ui-plot";
import { ExampleCard, ExampleList, type ExampleProps } from "./ExampleCard";

export function BidirectionalBarPlotExample(props: ExampleProps = {}) {
  const i18n = useI18n();
  const t = (zh: string, en: string) => i18n.locale().startsWith("zh") ? zh : en;
  const weekend = signal(false);
  const data = () => [48,62,23,42,35].map((n,i) => ({
    key: String(i), label: t("产线 ", "Line ") + "ABCDE"[i],
    left: weekend() ? Math.round(n * .6) : n, right: [29,50,46,63,22][i],
  }));
  const mix = [53,62,45,28];
  const gap = (v: {left:number;right:number}) => Math.abs(v.left-v.right);
  const ranked = [40,60,80,70].map((left,i) => ({key:String(i),label:"ABCD"[i],left,right:[42,48,55,89][i]}))
    .sort((a,b) => gap(b)-gap(a));
  return (
    <ExampleList testID="demo-BidirectionalBarPlot">
      <ExampleCard title={["按班次比较到岗人数", "Compare staffing by shift"]}>
        {/* @demo */}
        <View style={css.sample}>
          <Switch testID="shift-weekend" label={t("周末排班", "Weekend schedule")} checked={weekend()} onChange={weekend.set} />
          <BidirectionalBarPlot testID="shift-pairs" data={data()} labels={[t("日班","Day"), t("夜班","Night")]}
            summary={t("左侧日班，右侧夜班，两侧共用人数刻度", "Day shifts on the left, nights on the right. Both use the same scale.")} />
        </View>
        {props.footer?.("BidirectionalBarPlot")}
      </ExampleCard>
      <ExampleCard title={["比较每组内部占比", "Compare shares within each category"]}>
        {/* @demo */}
        <View style={css.sample}>
          <BidirectionalBarPlot testID="MirrorShare" summary={t("比较每组内部占比", "Compare shares within each category")}
            labels={[t("线上","Online"),t("线下","Offline")]} data={mix.map((n,i) => ({
              key:String(i),label:"ABCD"[i],left:n,right:100-n,
            }))} formatTooltip={(row,i) => row.label + " · " + mix[i] + "% / " + (100-mix[i]) + "%"} />
        </View>
        {props.footer?.("MirrorShare")}
      </ExampleCard>
      <ExampleCard title={["按两侧差距排序", "Rank by absolute difference"]}>
        {/* @demo */}
        <View style={css.sample}>
          <BidirectionalBarPlot testID="MirrorGap" summary={t("按两侧差距排序", "Rank by absolute difference")}
            labels={[t("计划","Plan"),t("实绩","Actual")]} data={ranked}
            formatTooltip={(row,i) => row.label + " · Δ " + (ranked[i].right - ranked[i].left)} />
        </View>
        {props.footer?.("MirrorGap")}
      </ExampleCard>
      <ExampleCard title={["分年龄段的人口结构", "Population pyramid by age"]}>
        {/* @demo */}
        <View style={css.sample}>
          <BidirectionalBarPlot testID="MirrorPopulation" summary={t("分年龄段的人口结构", "Population pyramid by age")}
            labels={[t("城区","Urban"),t("郊区","Rural")]} colors={[token("chart-3"),token("chart-5")]}
            data={["65+","45–64","25–44","15–24","0–14"].map((label,i) => ({
              key:label,label,left:[42,79,112,93,56][i],right:[65,87,68,54,33][i],
            }))} />
        </View>
        {props.footer?.("MirrorPopulation")}
      </ExampleCard>
    </ExampleList>
  );
}
