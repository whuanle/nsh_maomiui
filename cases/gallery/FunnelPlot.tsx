import * as css from "./FunnelPlot.css.ts";
import { token, signal } from "nsh";
import { Switch, Text, View, useI18n } from "maomi-ui";
import { FunnelPlot } from "maomi-ui-plot";
import { ExampleCard, ExampleList, type ExampleProps } from "./ExampleCard";

export function FunnelPlotExample(props: ExampleProps = {}) {
  const i18n = useI18n();
  const t = (zh: string, en: string) => i18n.locale().startsWith("zh") ? zh : en;
  const step = signal(true);
  const stages = () => [1250,850,425,340,289].map((value,i) => ({
    key: String(i), value, label: [t("曝光","Views"),t("详情","Details"),t("加购","Cart"),t("下单","Orders"),t("支付","Paid")][i],
  }));
  const paid = signal(false);
  return (
    <ExampleList testID="demo-FunnelPlot">
      <ExampleCard title={["从商品曝光到支付", "From views to payments"]}>
        {/* @demo */}
        <View style={css.sample}>
          <Switch testID="funnel-previous" label={t("与上一步比较", "Compare with previous stage")}
            checked={step()} onChange={step.set} />
          <FunnelPlot testID="conversion" data={stages()} conversion={step() ? "previous" : "first"} selected="4" height={250}
            summary={t("商品购买转化率", "Product conversion rates")} />
          <Text style={css.note()}>{step() ? t("每一步除以上一步的人数", "Relative to the previous stage")
            : t("各阶段都除以总曝光人数", "Relative to all views")}</Text>
        </View>
        {props.footer?.("FunnelPlot")}
      </ExampleCard>
      <ExampleCard title={["逐步流失人数", "Losses between consecutive steps"]}>
        {/* @demo */}
        <View style={css.sample}>
          <FunnelPlot testID="FunnelDrop" summary={t("逐步流失人数", "Losses between consecutive steps")}
            data={stages()} conversion="previous" selected="2"
            formatTooltip={(row,i) => row.label + t(" · 流失 "," · Lost ") + (i ? stages()[i-1].value-stages()[i].value : 0)} />
        </View>
        {props.footer?.("FunnelDrop")}
      </ExampleCard>
      <ExampleCard title={["切换渠道对照转化", "Compare conversions by channel"]}>
        {/* @demo */}
        <View style={css.sample}>
          <Switch label={t("付费流量","Paid traffic")} checked={paid()} onChange={paid.set} />
          <FunnelPlot testID="FunnelBranch" summary={t("切换渠道对照转化", "Compare conversions by channel")}
            data={stages().map((s,i) => ({ ...s, value:(paid() ? [500,320,150,90,62] : [750,530,275,250,227])[i] }))}
            selected="4" />
        </View>
        {props.footer?.("FunnelBranch")}
      </ExampleCard>
      <ExampleCard title={["按日查看用户留存", "Cohort retention by day"]}>
        {/* @demo */}
        <View style={css.sample}>
          <FunnelPlot testID="FunnelRetention" summary={t("按日查看用户留存", "Cohort retention by day")}
            data={[840,600,380,250,177].map((value,i) => ({
              key:String(i),label:["D0","D1","D7","D14","D30"][i],value,color:token("chart-1"),
            }))} conversion="first" selected="4" />
        </View>
        {props.footer?.("FunnelRetention")}
      </ExampleCard>
    </ExampleList>
  );
}
