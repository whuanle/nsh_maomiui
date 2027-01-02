import * as css from "./FlowDirectionPlot.css.ts";
import { signal } from "nsh";
import { Slider, Switch, View, useI18n } from "maomi-ui";
import { FlowDirectionPlot } from "maomi-ui-plot";
import { ExampleCard, ExampleList, type ExampleProps } from "./ExampleCard";

export function FlowDirectionPlotExample(props: ExampleProps = {}) {
  const i18n = useI18n();
  const t = (zh: string, en: string) => i18n.locale().startsWith("zh") ? zh : en;
  const vertical = signal(false);
  const nodes = () => [
    { key: "start", label: t("首页","Home") }, { key: "a", label: t("搜索","Search") },
    { key: "b", label: t("推荐","Feed") }, { key: "end", label: t("详情","Detail") },
  ];
  const edges = [
    { from: "start", to: "a", weight: 680 }, { from: "start", to: "b", weight: 320 },
    { from: "a", to: "end", weight: 340 }, { from: "b", to: "end", weight: 90 },
  ];
  const share = signal(60);
  const steps = () => [t("注册","Sign up"),t("激活","Activate"),t("试用","Trial"),t("订阅","Subscribe")]
    .map((label,i) => ({key:String(i),label}));
  const sources = () => [t("自然","Organic"),t("推广","Paid"),t("分享","Social"),t("到访","Visits")]
    .map((label,i) => ({key:String(i),label}));
  return (
    <ExampleList testID="demo-FlowDirectionPlot">
      <ExampleCard title={["按访问量查看页面流向", "Follow page traffic by volume"]}>
        {/* @demo */}
        <View style={css.sample}>
          <Switch testID="flow-down" label={t("从上向下排列","Arrange top to bottom")} checked={vertical()} onChange={vertical.set} />
          <FlowDirectionPlot testID="process-graph" nodes={nodes()} edges={edges} direction={vertical() ? "down" : "right"}
            height={262} summary={t("箭头表示流向，线条越粗访问量越大","Line weights reflect visit counts")} />
        </View>
        {props.footer?.("FlowDirectionPlot")}
      </ExampleCard>
      <ExampleCard title={["动态分流与流量守恒", "Allocate flow while preserving the total"]}>
        {/* @demo */}
        <View style={css.sample}>
          <Slider accessibilityLabel={t("动态分流与流量守恒", "Allocate flow while preserving the total")} min={10} max={90} step={10} value={share()}
            onChange={v => { if (typeof v==="number") share.set(v); }} />
          <FlowDirectionPlot testID="FlowBalance" summary={t("动态分流与流量守恒", "Allocate flow while preserving the total")}
            nodes={nodes()} edges={[
              {from:"start",to:"a",weight:share()}, {from:"start",to:"b",weight:100-share()},
              {from:"a",to:"end",weight:share()}, {from:"b",to:"end",weight:100-share()},
            ]} />
        </View>
        {props.footer?.("FlowBalance")}
      </ExampleCard>
      <ExampleCard title={["逐级转化与流量衰减", "Show volume lost between stages"]}>
        {/* @demo */}
        <View style={css.sample}>
          <FlowDirectionPlot testID="FlowAttrition" summary={t("逐级转化与流量衰减", "Show volume lost between stages")}
            direction="down" height={316} nodes={steps()} edges={[1000,720,410].map((weight,i) => ({
              from:String(i),to:String(i+1),weight,
            }))} />
        </View>
        {props.footer?.("FlowAttrition")}
      </ExampleCard>
      <ExampleCard title={["对照多条来源路径", "Compare traffic from distinct origins"]}>
        {/* @demo */}
        <View style={css.sample}>
          <FlowDirectionPlot testID="FlowSource" summary={t("对照多条来源路径", "Compare traffic from distinct origins")}
            nodes={sources()} edges={[64,28,8].map((weight,i) => ({from:String(i),to:"3",weight}))}
            selected="3" />
        </View>
        {props.footer?.("FlowSource")}
      </ExampleCard>
    </ExampleList>
  );
}
