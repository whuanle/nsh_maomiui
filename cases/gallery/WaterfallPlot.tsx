import * as css from "./WaterfallPlot.css.ts";
import { signal } from "nsh";
import { Switch, View, useI18n } from "maomi-ui";
import { WaterfallPlot } from "maomi-ui-plot";
import { ExampleCard, ExampleList, type ExampleProps } from "./ExampleCard";

export function WaterfallPlotExample(props: ExampleProps = {}) {
  const i18n = useI18n();
  const t = (zh: string, en: string) => i18n.locale().startsWith("zh") ? zh : en;
  const returns = signal(true);
  const lines = signal(true);
  const stock = () => [
    { key: "start", label: t("期初", "Open"), value: 60 },
    { key: "buy", label: t("入库", "Inbound"), value: 30 },
    { key: "sold", label: t("售出", "Sales"), value: -45 },
    { key: "sub", label: t("小计", "Subtotal"), total: true },
    { key: "return", label: t("退回", "Returns"), value: returns() ? 12 : 0 },
    { key: "waste", label: t("损耗", "Loss"), value: -4 },
    { key: "end", label: t("期末", "Close"), total: true },
  ];
  const drivers = [21,-32,-12,17].map((value,i) => ({key:String(i),label:"ABCD"[i],value})).sort((a,b) => Math.abs(b.value)-Math.abs(a.value));
  return (
    <ExampleList testID="demo-WaterfallPlot">
      <ExampleCard title={["查看库存从期初到期末的变化", "Track the change in stock"]}>
        {/* @demo */}
        <View style={css.sample}>
          <View style={css.row}>
            <Switch testID="stock-returns" label={t("计入退货", "Include returns")} checked={returns()} onChange={returns.set} />
            <Switch testID="stock-lines" label={t("连接线", "Connectors")} checked={lines()} onChange={lines.set} />
          </View>
          <WaterfallPlot testID="stock-changes" data={stock()} selected="end" connectors={lines()}
            summary={t("库存增减，单位为件", "Changes in inventory, in units")} />
        </View>
        {props.footer?.("WaterfallPlot")}
      </ExampleCard>
      <ExampleCard title={["跨越零点的盈亏变化", "Balance crossing zero"]}>
        {/* @demo */}
        <View style={css.sample}>
          <WaterfallPlot testID="WaterfallLoss" summary={t("跨越零点的盈亏变化", "Balance crossing zero")}
            data={[
              {key:"a",label:"Q1",value:45}, {key:"b",label:"Q2",value:-70},
              {key:"c",label:"Q3",value:14}, {key:"d",label:"Q4",value:33},
              {key:"net",label:t("全年","Year"),total:true},
            ]} selected="net" format={v => v + "k"} />
        </View>
        {props.footer?.("WaterfallLoss")}
      </ExampleCard>
      <ExampleCard title={["从毛利到净利的分段小计", "Subtotals from gross to net profit"]}>
        {/* @demo */}
        <View style={css.sample}>
          <WaterfallPlot testID="WaterfallStages" summary={t("从毛利到净利的分段小计", "Subtotals from gross to net profit")}
            data={[
              {key:"sales",label:t("收入","Sales"),value:180}, {key:"cost",label:t("成本","Cost"),value:-80},
              {key:"gross",label:t("毛利","Gross"),total:true}, {key:"tax",label:t("税费","Tax"),value:-23},
              {key:"net",label:t("净利","Net"),total:true},
            ]} selected="gross" format={v => "¥" + v} />
        </View>
        {props.footer?.("WaterfallStages")}
      </ExampleCard>
      <ExampleCard title={["按贡献度排列增减项", "Rank changes by absolute contribution"]}>
        {/* @demo */}
        <View style={css.sample}>
          <WaterfallPlot testID="WaterfallSort" summary={t("按贡献度排列增减项", "Rank changes by absolute contribution")}
            data={[{key:"base",label:t("基准","Base"),value:88}, ...drivers, {key:"end",label:t("结果","End"),total:true}]}
            connectors={false} selected="end" />
        </View>
        {props.footer?.("WaterfallSort")}
      </ExampleCard>
    </ExampleList>
  );
}
