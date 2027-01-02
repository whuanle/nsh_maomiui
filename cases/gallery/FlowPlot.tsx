import * as css from "./FlowPlot.css.ts";
import { signal } from "nsh";
import { Switch, View, useI18n } from "maomi-ui";
import { FlowPlot } from "maomi-ui-plot";
import { ExampleCard, ExampleList, type ExampleProps } from "./ExampleCard";

export function FlowPlotExample(props: ExampleProps = {}) {
  const i18n = useI18n();
  const t = (zh: string, en: string) => i18n.locale().startsWith("zh") ? zh : en;
  const vertical = signal(false);
  const nodes = () => [
    { key: "start", label: t("登记","Open") }, { key: "a", label: t("诊断","Diagnose") },
    { key: "b", label: t("回访","Call") }, { key: "end", label: t("归档","Close") },
  ];
  const edges = [
    { from: "start", to: "a" }, { from: "start", to: "b" },
    { from: "a", to: "end" }, { from: "b", to: "end" },
  ];
  const stage = signal("1");
  const steps = () => [t("发起","Start"),t("复核","Review"),t("批准","Accept"),t("归档","File")]
    .map((label,i) => ({key:String(i),label}));
  const follow = signal(false);
  const queues = () => [t("电话","Call"),t("邮件","Email"),t("消息","Chat"),t("工单","Ticket")]
    .map((label,i) => ({key:String(i),label}));
  return (
    <ExampleList testID="demo-FlowPlot">
      <ExampleCard title={["查看工单流转步骤", "Follow a service request"]}>
        {/* @demo */}
        <View style={css.sample}>
          <Switch testID="flow-down" label={t("从上向下排列","Arrange top to bottom")} checked={vertical()} onChange={vertical.set} />
          <FlowPlot testID="process-graph" nodes={nodes()} edges={edges} direction={vertical() ? "down" : "right"}
            height={262} summary={t("选择一个步骤，查看与它相连的节点","Select a step to highlight its connections")} />
        </View>
        {props.footer?.("FlowPlot")}
      </ExampleCard>
      <ExampleCard title={["串行审批与当前环节", "Linear approval steps with current stage"]}>
        {/* @demo */}
        <View style={css.sample}>
          <FlowPlot testID="FlowSequence" summary={t("串行审批与当前环节", "Linear approval steps with current stage")}
            nodes={steps()} edges={steps().slice(1).map((d,i) => ({from:steps()[i].key,to:d.key}))}
            selected={stage()} onSelect={stage.set} height={148} />
        </View>
        {props.footer?.("FlowSequence")}
      </ExampleCard>
      <ExampleCard title={["分支流程与可选步骤", "Toggle an optional workflow branch"]}>
        {/* @demo */}
        <View style={css.sample}>
          <Switch label={t("需要回访","Add follow-up")} checked={follow()} onChange={follow.set} />
          <FlowPlot testID="FlowFork" summary={t("分支流程与可选步骤", "Toggle an optional workflow branch")}
            nodes={nodes().filter(n => follow() || n.key!=="b")}
            edges={edges.filter(e => follow() || e.from!=="b" && e.to!=="b")} />
        </View>
        {props.footer?.("FlowFork")}
      </ExampleCard>
      <ExampleCard title={["多个来源合并到一处处理", "Merge several incoming queues"]}>
        {/* @demo */}
        <View style={css.sample}>
          <FlowPlot testID="FlowMerge" summary={t("多个来源合并到一处处理", "Merge several incoming queues")}
            nodes={queues()} direction="down" height={228}
            edges={queues().slice(0,3).map(q => ({from:q.key,to:"3"}))} selected="3" />
        </View>
        {props.footer?.("FlowMerge")}
      </ExampleCard>
    </ExampleList>
  );
}
