import * as css from "./TinyPlot.css.ts";
import { signal } from "nsh";
import { Slider, Text, ToggleGroup, View, useI18n } from "maomi-ui";
import { TinyPlot } from "maomi-ui-plot";
import { ExampleCard, ExampleList, type ExampleProps } from "./ExampleCard";

export function TinyPlotExample(props: ExampleProps = {}) {
  const i18n = useI18n();
  const t = (zh: string, en: string) => i18n.locale().startsWith("zh") ? zh : en;
  const kind = signal<"area" | "line" | "column">("area");
  const active = signal<number | null>(null);
  const orders = [15,12,18,22,14,11,15,17,24,28,25,27];
  const first = signal(5);
  return (
    <ExampleList testID="demo-TinyPlot">
      <ExampleCard title={["把趋势放进指标卡", "Embed a trend in a metric"]}>
        {/* @demo */}
        <View style={css.sample}>
          <ToggleGroup value={kind()} allowDeselect={false} onValueChange={v => { if (v) kind.set(v); }} options={[
            { value: "area", label: t("面积","Area") }, { value: "line", label: t("折线","Line") },
            { value: "column", label: t("柱形","Column"), testID: "tiny-column" },
          ]} />
          <View style={css.row}>
            <Text style={css.readout()}>{t("订单量", "Orders")} · {orders[active() ?? orders.length-1]}</Text>
            <View style={css.spark}>
              <TinyPlot testID="order-spark" kind={kind()} data={orders} height={58} domain={[0,32]}
                summary={t("最近十二小时订单", "Orders in the last 12 hours")} onHoverChange={active.set} />
            </View>
          </View>
        </View>
        {props.footer?.("TinyPlot")}
      </ExampleCard>
      <ExampleCard title={["共用量程比较两条趋势", "Compare sparklines on one scale"]}>
        {/* @demo */}
        <View style={css.sample}>
          <TinyPlot testID="TinyFixed" summary={t("共用量程比较两条趋势", "Compare sparklines on one scale")}
            kind="line" data={orders} height={68} domain={[0,50]} />
          <TinyPlot summary={t("退货数","Returns")} kind="line" data={orders.map(n => n%7)} height={68} domain={[0,50]} />
        </View>
        {props.footer?.("TinyFixed")}
      </ExampleCard>
      <ExampleCard title={["零线两侧的净变化", "Columns above and below zero"]}>
        {/* @demo */}
        <View style={css.sample}>
          <TinyPlot testID="TinyNet" summary={t("零线两侧的净变化", "Columns above and below zero")}
            kind="column" height={96} domain={[-12,12]} data={orders.slice(1).map((n,i) => n-orders[i])} />
        </View>
        {props.footer?.("TinyNet")}
      </ExampleCard>
      <ExampleCard title={["滚动查看最近七天", "Rolling seven-day preview"]}>
        {/* @demo */}
        <View style={css.sample}>
          <TinyPlot testID="TinyPeriod" summary={t("滚动查看最近七天", "Rolling seven-day preview")}
            kind="area" height={90} data={orders.slice(first(),first()+7)} domain={[0,32]} />
          <Slider accessibilityLabel={t("滚动查看最近七天", "Rolling seven-day preview")} value={first()} min={0} max={5} step={1}
            onChange={v => { if (typeof v === "number") first.set(v); }} />
        </View>
        {props.footer?.("TinyPeriod")}
      </ExampleCard>
    </ExampleList>
  );
}
