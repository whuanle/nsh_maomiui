import * as css from "./TrendPlot.css.ts";
import { signal } from "nsh";
import { Switch, Text, View, useI18n } from "maomi-ui";
import { movingAverage, TrendPlot } from "maomi-ui-plot";
import { ExampleCard, ExampleList, type ExampleProps } from "./ExampleCard";

export function TrendPlotExample(props: ExampleProps = {}) {
  const i18n = useI18n();
  const t = (zh: string, en: string) => i18n.locale().startsWith("zh") ? zh : en;
  const compare = signal(true);
  const selected = signal("06/11");
  const days = [82, 105, 96, 142, 118, 164, 121].map((value, i) => ({
    key: "06/" + String(i + 8).padStart(2, "0"), value, previous: [76, 99, 108, 109, 123, 125, 94][i],
  }));
  const day = () => days.find(row => row.key === selected())!;
  const average = movingAverage(days.map(d => d.value), 3);
  const growth = days.slice(1).map((d,i) => ({ key:d.key, label:d.key, value:d.value - days[i].value }));
  const best = growth.reduce((a,b) => a.value > b.value ? a : b);
  return (
    <ExampleList testID="demo-TrendPlot">
      <ExampleCard title={["每日订单与上周同期", "Daily orders and last week"]}>
        {/* @demo */}
        <View style={css.sample}>
          <View style={css.row}>
            <Switch testID="trend-compare" label={t("对比上周", "Compare last week")} checked={compare()} onChange={compare.set} />
            <Text testID="trend-orders" style={css.readout()}>{day().key} · {day().value}{t(" 单", " orders")}</Text>
          </View>
          <TrendPlot testID="trend-orders-chart" height={210} summary={t("点击柱子选择日期", "Select a day by clicking a bar")}
            data={days.map(row => ({ ...row, label: row.key, comparison: compare() ? row.previous : undefined }))}
            selected={selected()} onSelect={selected.set} />
          <Text style={css.note()}>{t("点击柱子查看当天订单量。", "Click a bar to see daily orders.")}</Text>
        </View>
        {props.footer?.("TrendPlot")}
      </ExampleCard>
      <ExampleCard title={["移动平均与每日订单", "Moving average and daily orders"]}>
        {/* @demo */}
        <View style={css.sample}>
          <TrendPlot testID="TrendMean" summary={t("移动平均与每日订单", "Moving average and daily orders")}
            data={days.map((d,i) => ({ ...d, label: d.key, comparison: average[i]! }))}
            describe={d => d.label + t(" · 三日均值 ", " · 3-day mean ") + d.comparison!.toFixed(1)} />
        </View>
        {props.footer?.("TrendMean")}
      </ExampleCard>
      <ExampleCard title={["双轴对照订单量与转化率", "Dual axes for volume and conversion"]}>
        {/* @demo */}
        <View style={css.sample}>
          <TrendPlot testID="TrendRatio" summary={t("双轴对照订单量与转化率", "Dual axes for volume and conversion")}
            dualAxis data={days.map((d,i) => ({...d, label:d.key, comparison:[8,9,7,11,8,12,10][i]}))}
            describe={d => d.value + t(" 单 · 转化率 ", " orders · Conversion ") + d.comparison + "%"} />
        </View>
        {props.footer?.("TrendRatio")}
      </ExampleCard>
      <ExampleCard title={["定位最大日增量", "Find the biggest daily increase"]}>
        {/* @demo */}
        <View style={css.sample}>
          <TrendPlot testID="TrendFocus" summary={t("定位最大日增量", "Find the biggest daily increase")}
            data={growth} selected={best.key}
            describe={d => d.label + " · " + (d.value > 0 ? "+" : "") + d.value} />
          <Text>{best.label} · +{best.value}</Text>
        </View>
        {props.footer?.("TrendFocus")}
      </ExampleCard>
    </ExampleList>
  );
}
