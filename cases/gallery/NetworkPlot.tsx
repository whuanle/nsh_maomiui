import * as css from "./NetworkPlot.css.ts";
import { signal } from "nsh";
import { Button, Switch, Text, View, useI18n } from "maomi-ui";
import { NetworkPlot, layeredLayout, traceNetwork } from "maomi-ui-plot";
import { ExampleCard, ExampleList, type ExampleProps } from "./ExampleCard";

export function NetworkPlotExample(props: ExampleProps = {}) {
  const i18n = useI18n();
  const t = (zh: string, en: string) => i18n.locale().startsWith("zh") ? zh : en;
  const force = signal(false);
  const directed = signal(true);
  const selected = signal("hub");
  const nodes = [
    { key: "A", label: "A", x: 0.06, y: 0.1 },
    { key: "B", label: "B", x: 0.06, y: 0.9 },
    { key: "hub", label: "Hub", x: 0.48, y: 0.5 },
    { key: "C", label: "C", x: 0.94, y: 0.1 },
    { key: "D", label: "D", x: 0.94, y: 0.9 },
  ];
  const edges = [
    { from: "A", to: "hub", weight: 9 }, { from: "B", to: "hub", weight: 16 },
    { from: "hub", to: "C", weight: 21 }, { from: "hub", to: "D", weight: 4 },
  ];
  const cycle = "ABCDEF".split("").map(key => ({key,label:key}));
  const focus = signal("hub");
  const neighbors = () => nodes.filter(n => n.key === focus() ||
    edges.some(e => [e.from,e.to].includes(n.key) && [e.from,e.to].includes(focus())));
  const major = signal(false);
  const steps = [
    {key:"raw",label:t("原料","Input")},{key:"work",label:t("加工","Build")},
    {key:"qc",label:t("质检","Check")},{key:"repair",label:t("返工","Rework")},
    {key:"pack",label:t("包装","Pack")},{key:"out",label:t("发货","Ship")},
    {key:"hold",label:t("隔离","Hold")},
  ];
  const paths = [["raw","work"],["work","qc"],["qc","repair"],["repair","qc"],["qc","pack"],["pack","out"],
    ["qc","hold"],["hold","hold"]].map(([from,to]) => ({from,to}));
  const cycles = layeredLayout(steps,paths).cycles;
  const tasks = ["A","B","C","D","E","F","G","H"].map(key => ({key,label:key}));
  const dependencies = ["AC","AD","CD","BD","BE","DF","EG","FH","GH","BH"].map(([from,to]) => ({from,to}));
  const upstream = signal(true);
  const target = signal("D");
  const trace = () => upstream() ? "upstream" : "downstream";
  const related = () => traceNetwork(tasks,dependencies,target(),trace()).slice(1);
  return (
    <ExampleList testID="demo-NetworkPlot">
      <ExampleCard title={["配送网络 · 选择站点查看相邻线路", "Distribution network · Select a stop to highlight routes"]}>
        {/* @demo */}
        <View style={css.sample}>
          <Switch testID="network-arrows" label={t("显示配送方向", "Show delivery direction")}
            checked={directed()} onChange={directed.set} />
          <Switch testID="network-force" label={t("力导向布局", "Force-directed layout")}
            checked={force()} onChange={force.set} />
          <NetworkPlot layout={force() ? "force" : undefined} testID="route-network" summary={t("四个站点与中转站的路线", "Four stops and a hub")}
            height={232} nodes={nodes} edges={edges} directed={directed()} selected={selected()} onSelect={selected.set}
            describe={node => node.label + " · " + t("相邻线路 ", "Connected routes ") +
              edges.filter(edge => edge.from === node.key || edge.to === node.key).length} />
          <Text style={css.note()}>{t("线条越粗，配送量越大。点击站点锁定高亮。", "Thicker lines carry more deliveries. Click a stop to pin it.")}</Text>
        </View>
        {props.footer?.("NetworkPlot")}
      </ExampleCard>
      <ExampleCard title={["环形布局与循环依赖", "Circular layout for a dependency cycle"]}>
        {/* @demo */}
        <View style={css.sample}>
          <NetworkPlot testID="NetworkCycle" summary={t("环形布局与循环依赖", "Circular layout for a dependency cycle")}
            nodes={cycle} directed edges={cycle.map((d,i) => ({from:d.key,to:cycle[(i+1)%cycle.length].key}))}
            describe={d => d.label + " → " + cycle[(cycle.findIndex(n => n.key === d.key)+1)%cycle.length].label} />
        </View>
        {props.footer?.("NetworkCycle")}
      </ExampleCard>
      <ExampleCard title={["仅查看一跳邻居", "Explore a one-hop neighborhood"]}>
        {/* @demo */}
        <View style={css.sample}>
          <NetworkPlot testID="NetworkNeighbors" summary={t("仅查看一跳邻居", "Explore a one-hop neighborhood")}
            nodes={neighbors()} edges={edges} selected={focus()} onSelect={focus.set} directed
            describe={node => node.label + " · " + edges.filter(e => [e.from,e.to].includes(node.key)).length + t(" 条线路"," routes")} />
          <Button size="small" label={t("返回中转站","Back to hub")} onPress={() => focus.set("hub")} />
        </View>
        {props.footer?.("NetworkNeighbors")}
      </ExampleCard>
      <ExampleCard title={["按运量筛选力导向网络", "Filter a force layout by volume"]}>
        {/* @demo */}
        <View style={css.sample}>
          <Switch label={t("只看主干线路","Major routes only")} checked={major()} onChange={major.set} />
          <NetworkPlot testID="NetworkWeight" summary={t("按运量筛选力导向网络", "Filter a force layout by volume")}
            nodes={nodes} edges={edges.filter(e => !major() || e.weight>=10)} layout="force" height={254} />
        </View>
        {props.footer?.("NetworkWeight")}
      </ExampleCard>
      <ExampleCard title={["分层布局 · 返工回路与自环", "Layered layout · Rework cycle and self-loop"]}>
        {/* @demo */}
        <View style={css.sample}>
          <NetworkPlot testID="NetworkLayered" layout="layered" directed height={276} nodes={steps} edges={paths}
            summary={t("质检和返工同层，隔离有自环","Inspection and rework share a layer. Hold has a self-loop.")}
            describe={d => d.label + " · " + paths.filter(e => e.from === d.key).length + t(" 条出边"," outgoing edges")} />
          <Text style={css.note()}>{t("循环依赖","Cycles")} · {cycles.map(g => g.map(i => steps[i].label).join(" ⇄ ")).join(" / ")}</Text>
        </View>
        {props.footer?.("NetworkLayered")}
      </ExampleCard>
      <ExampleCard title={["跨层依赖 · 追溯上游与下游影响", "Long edges · Trace upstream or downstream dependencies"]}>
        {/* @demo */}
        <View style={css.sample}>
          <Switch testID="trace-direction" label={t("向上游追溯","Trace upstream")} checked={upstream()} onChange={upstream.set} />
          <NetworkPlot testID="NetworkTrace" layout="layered" directed height={252} trace={trace()} nodes={tasks} edges={dependencies}
            selected={target()} onSelect={target.set} summary={t("选择任务查看依赖路径","Select a task to trace its dependencies")}
            describe={d => d.label + " · " + (traceNetwork(tasks,dependencies,d.key,trace()).length-1) + t(" 项关联"," related tasks")} />
          <Text testID="trace-keys" style={css.note()}>{target()} · {upstream() ? t("上游","Upstream") : t("下游","Downstream")} · {related().join(" / ") || "—"}</Text>
        </View>
        {props.footer?.("NetworkTrace")}
      </ExampleCard>
    </ExampleList>
  );
}
