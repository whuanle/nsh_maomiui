import * as css from "./Sankey.css.ts";
import { signal } from "nsh";
import { Switch, Text, View, useI18n } from "maomi-ui";
import { Plot, Sankey } from "maomi-ui-plot";
import { ExampleCard, ExampleList, type ExampleProps } from "./ExampleCard";

export function SankeyExample(props: ExampleProps = {}) {
  const i18n = useI18n();
  const t = (zh: string, en: string) => i18n.locale().startsWith("zh") ? zh : en;
  const reroute = signal(false);
  const rail = () => reroute() ? 80 : 50;
  const nodes = () => [
    { name: t("北仓", "North") }, { name: t("南仓", "South") }, { name: t("分拨", "Hub") },
    { name: t("铁路", "Rail") }, { name: t("公路", "Road") },
  ];
  const fills = ["fill-chart-1", "fill-chart-2", "fill-chart-3", "fill-chart-4", "fill-chart-5"];
  return (
    <ExampleList testID="demo-Sankey">
      <ExampleCard title={["追踪两座仓库的货物流向", "Trace shipments from two warehouses"]}>
        {/* @demo */}
        <View style={css.sample}>
          <View style={css.row}>
            <Switch testID="flow-divert" label={t("将 30 件改走铁路", "Move 30 items to rail")}
              checked={reroute()} onChange={reroute.set} />
            <Text testID="flow-total" style={css.readout()}>{t("铁路 ", "Rail ") + rail() + t(" · 公路 ", " · Road ") + (120 - rail())}</Text>
          </View>
          <Plot testID="freight-flow" style={css.flow} data={nodes()}
            summary={t("120 件货物经分拨中心转运", "120 items pass through the hub")}>
            <Sankey links={[
              { source: 0, target: 2, value: 72 }, { source: 1, target: 2, value: 48 },
              { source: 2, target: 3, value: rail() }, { source: 2, target: 4, value: 120 - rail() },
            ]} nodeWidth={14} nodeCornerRadius={4} nodePadding={34} hoverDim={0.45}
              nodeClass={(_, i) => fills[i]} linkClass={link => fills[link.source === 2 ? link.target : link.source] + "/30"}
              nodeLabel="name" nodeLabelClass={css.label} valueLabel={(_, value) => String(value)} valueLabelClass={css.muted} />
          </Plot>
        </View>
        {props.footer?.("Sankey")}
      </ExampleCard>
      <ExampleCard title={["单一来源与多项支出", "Break down a single budget"]}>
        {/* @demo */}
        <View style={css.sample}>
          <Plot testID="SankeySource" summary={t("单一来源与多项支出", "Break down a single budget")} style={css.flow}
            data={[t("总额","Total"), t("物料","Parts"), t("人工","Labor"), t("物流","Freight")].map(name => ({name}))}>
            <Sankey links={[
              {source:0,target:1,value:53},
              {source:0,target:2,value:34},
              {source:0,target:3,value:13},
            ]} nodeWidth={12} nodePadding={24} nodeCornerRadius={3}
              nodeLabel="name" nodeLabelClass={css.label} nodeClass={(_,i) => fills[i%fills.length]}
              linkClass={edge => fills[edge.source%fills.length]+"/30"}
              valueLabel={(_,v) => String(v)} valueLabelClass={css.muted} />
          </Plot>
        </View>
        {props.footer?.("SankeySource")}
      </ExampleCard>
      <ExampleCard title={["多渠道分配到两座仓库", "Allocate three channels across warehouses"]}>
        {/* @demo */}
        <View style={css.sample}>
          <Plot testID="SankeyMix" summary={t("多渠道分配到两座仓库", "Allocate three channels across warehouses")} style={css.flow}
            data={[t("线上","Web"), t("零售","Retail"), t("团购","Bulk"), t("东仓","East"), t("西仓","West")].map(name => ({name}))}>
            <Sankey links={[
              {source:0,target:3,value:24},
              {source:0,target:4,value:12},
              {source:1,target:3,value:18},
              {source:1,target:4,value:24},
              {source:2,target:3,value:10},
              {source:2,target:4,value:12},
            ]} nodeWidth={12} nodePadding={24} nodeCornerRadius={3}
              nodeLabel="name" nodeLabelClass={css.label} nodeClass={(_,i) => fills[i%fills.length]}
              linkClass={edge => fills[edge.source%fills.length]+"/30"}
              valueLabel={(_,v) => String(v)} valueLabelClass={css.muted} />
          </Plot>
        </View>
        {props.footer?.("SankeyMix")}
      </ExampleCard>
      <ExampleCard title={["跟踪多阶段流失去向", "Trace exits across a checkout funnel"]}>
        {/* @demo */}
        <View style={css.sample}>
          <Plot testID="SankeyExit" summary={t("跟踪多阶段流失去向", "Trace exits across a checkout funnel")} style={css.flow}
            data={[t("浏览","View"), t("加购","Cart"), t("离开","Exit"), t("支付","Paid"), t("放弃","Drop")].map(name => ({name}))}>
            <Sankey links={[
              {source:0,target:1,value:72},
              {source:0,target:2,value:28},
              {source:1,target:3,value:54},
              {source:1,target:4,value:18},
            ]} nodeWidth={12} nodePadding={24} nodeCornerRadius={3}
              nodeLabel="name" nodeLabelClass={css.label} nodeClass={(_,i) => fills[i%fills.length]}
              linkClass={edge => fills[edge.source%fills.length]+"/30"}
              valueLabel={(_,v) => String(v)} valueLabelClass={css.muted} />
          </Plot>
        </View>
        {props.footer?.("SankeyExit")}
      </ExampleCard>
    </ExampleList>
  );
}
