import * as css from "./PlotMetric.css.ts";
import { signal } from "nsh";
import { Slider, Switch, View, useI18n } from "maomi-ui";
import { TinyPlot, relativeChange, PlotMetric } from "maomi-ui-plot";
import { ExampleCard, ExampleList, type ExampleProps } from "./ExampleCard";

export function PlotMetricExample(props: ExampleProps = {}) {
  const i18n = useI18n();
  const t = (zh: string, en: string) => i18n.locale().startsWith("zh") ? zh : en;
  const busy = signal(false);
  const pending = () => busy() ? 128 : 24;
  const latency = signal(260);
  const daily = [53,68,60,73,81,78,94];
  return (
    <ExampleList testID="demo-PlotMetric">
      <ExampleCard title={["订单处理速度与积压告警", "Order throughput and backlog alert"]}>
        {/* @demo */}
        <View style={css.sample}>
          <Switch testID="metric-surge" label={t("模拟高峰", "Simulate busy period")} checked={busy()} onChange={busy.set} />
          <View style={css.row}>
            <PlotMetric testID="metric-processed" label={t("本小时已处理", "Processed this hour")}
              value={busy() ? "872" : "476"} detail={t("单位为订单数", "Orders")} />
            <PlotMetric testID="metric-backlog" label={t("等待处理", "Pending")} value={String(pending())} alert={pending() > 100}
              detail={pending() > 100 ? t("超过 100 单阈值", "Over 100 pending") : t("队列正常", "Queue normal")} />
          </View>
        </View>
        {props.footer?.("PlotMetric")}
      </ExampleCard>
      <ExampleCard title={["对比上周与百分比变化", "Compare weekly totals and percent change"]}>
        {/* @demo */}
        <View style={css.sample}>
          <PlotMetric label={t("活跃用户","Active users")} value="1,275"
            detail={t("较上周增加 ","Week over week +") + (100 * relativeChange(1275,1200)!).toFixed(2) + "%"} />
        </View>
        {props.footer?.("MetricChange")}
      </ExampleCard>
      <ExampleCard title={["延迟阈值告警", "Latency alert at a set threshold"]}>
        {/* @demo */}
        <View style={css.sample}>
          <PlotMetric label="P95" value={latency() + " ms"} detail={t("上限 200 ms","Limit 200 ms")} alert={latency() > 200} />
          <Slider accessibilityLabel="P95" min={50} max={450} step={10} value={latency()}
            onChange={n => { if (typeof n === "number") latency.set(n); }} />
        </View>
        {props.footer?.("MetricLimit")}
      </ExampleCard>
      <ExampleCard title={["指标卡搭配迷你趋势", "Add a sparkline to a metric"]}>
        {/* @demo */}
        <View style={css.sample}>
          <View style={css.row}>
            <PlotMetric label={t("日活跃数","Daily active")} value={String(daily.at(-1))} detail={t("最近七天","Last 7 days")} />
            <TinyPlot summary={t("指标卡搭配迷你趋势", "Add a sparkline to a metric")} height={76} kind="area" data={daily} class="flex-1" />
          </View>
        </View>
        {props.footer?.("MetricSpark")}
      </ExampleCard>
    </ExampleList>
  );
}
