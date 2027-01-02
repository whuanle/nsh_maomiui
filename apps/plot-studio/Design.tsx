import { computed, signal, Text, token, View } from "nsh";
import { Switch, ToggleGroup, typography } from "maomi-ui";
import { createSeriesIndex, layeredLayout, NetworkPlot, PlotEditor, TimeSeriesPlot, traceNetwork,
  type NetworkTrace, type PlotConfig } from "maomi-ui-plot";
import type { EnergyReport } from "./readings";

const row = {flexDirection:"row",flexWrap:"wrap",alignItems:"center",gap:12} as const;
const panel = () => ({borderWidth:1,borderRadius:12,borderColor:token("border"),backgroundColor:token("card"),padding:18,gap:14});
const heading = () => ({...typography.subtitle,fontWeight:"600",color:token("foreground")} as const);
const note = () => ({...typography.body,color:token("muted-foreground")});

function energyConfig(report: EnergyReport): PlotConfig {
  const days = report.daily(), unit = report.costs() ? " 元" : " kWh";
  return {title:(report.site() || "全园") + " · " + (report.costs() ? "峰谷电费" : "峰谷用电量") + "与上周对比",
    categories:days.map(d => d.label),legend:true,series:[
      {label:"峰时",kind:"bar",unit,stacked:true,values:days.map(d => d.values.peak)},
      {label:"谷时",kind:"bar",unit,stacked:true,values:days.map(d => d.values.valley)},
      {label:"上周同期",kind:"line",unit,dashed:true,values:days.map(d => d.values.previous)},
    ]};
}

function Dependencies() {
  const nodes = ["来料","外协","加工","组装","质检","返工","入库","包装","发运","交付"].map(key => ({key,label:key}));
  const routes = [["来料","加工"],["外协","组装"],["加工","组装"],["组装","质检"],["质检","返工"],
    ["返工","质检"],["质检","入库"],["入库","发运"],["外协","包装"],["包装","发运"],["发运","交付"]];
  const repair = signal(true);
  const edges = computed(() => routes.filter(([a,b]) => repair() || (a !== "返工" && b !== "返工")).map(([from,to]) => ({from,to})));
  const visible = computed(() => nodes.filter(n => repair() || n.key !== "返工"));
  const graph = computed(() => layeredLayout(visible(),edges()));
  const focus = signal("质检"), mode = signal<NetworkTrace>("downstream");
  const related = computed(() => traceNetwork(visible(),edges(),focus(),mode()).slice(1));
  return <View style={panel()}>
    <View style={{...row,justifyContent:"space-between"}}>
      <Text style={heading()}>生产依赖关系</Text>
      <View style={row}>
        <ToggleGroup size="small" value={mode()} allowDeselect={false}
          onValueChange={v => { if (v) mode.set(v); }}
          options={[{value:"upstream",label:"追溯上游",testID:"trace-upstream"},{value:"neighbors",label:"相邻工序",testID:"trace-neighbors"},
            {value:"downstream",label:"影响下游",testID:"trace-downstream"}]} />
        <Switch label="返工回路" testID="trace-repair" checked={repair()} onChange={next => {
          if (!next && focus() === "返工") focus.set("质检");
          repair.set(next);
        }} />
      </View>
    </View>
    <Text style={note()} testID="design-network-info">{visible().length} 个节点 · {edges().length} 条连线 · {graph().levels} 层 · {graph().cycles.length} 组循环依赖</Text>
    <NetworkPlot testID="design-network" summary="点击工序查看上下游关系" nodes={visible()} edges={edges()} layout="layered"
      directed trace={mode()} selected={focus()} onSelect={focus.set} height={350}
      describe={n => n.label + " · 直接上游 " + edges().filter(e => e.to === n.key).length + " · 直接下游 " + edges().filter(e => e.from === n.key).length} />
    <View style={{...row,paddingTop:14,borderColor:token("border"),borderTopWidth:1}}>
      <Text style={heading()}>{focus()} · {mode() === "upstream" ? "上游依赖" : mode() === "downstream" ? "下游影响" : "相邻工序"}</Text>
      <Text style={note()} testID="design-relations">{related().join("、") || "无相关工序"}</Text>
    </View>
  </View>;
}

function Million() {
  const data = new Float64Array(1_000_000);
  for (let i=0; i<data.length; i++) data[i] = 45 + 18*Math.sin(i/14000) + 4*Math.cos(i/770);
  data[734321] = 126; data[281234] = -28;
  data.fill(NaN,485000,510000);
  const index = createSeriesIndex(data);
  return <View style={panel()}>
    <Text style={heading()}>传感器电流 · 100 万次采样</Text>
    <Text style={note()}>拖动框选一段曲线后放大，或点击「定位峰值」检查 734321 号采样。曲线断开处有 25,000 个样本缺测。</Text>
    <TimeSeriesPlot data={index} height={360} testID="design-million" summary="采样序号 · 按左右键逐点读取原始电流"
      formatValue={v => String(+v.toFixed(3)) + " mA"} />
  </View>;
}

export function Design(props: {report:EnergyReport;draft:PlotConfig | null;onChange:(value:PlotConfig) => void}) {
  const mode = signal<"editor" | "network" | "million">("editor");
  const base = energyConfig(props.report);
  return <View style={{gap:16}}>
    <View style={{...row,justifyContent:"space-between"}}>
      <ToggleGroup value={mode()} allowDeselect={false} variant="filled" onValueChange={v => { if (v) mode.set(v); }}
        options={[{value:"editor",label:"配置图表",testID:"design-editor"},{value:"network",label:"关系分析",testID:"design-graph"},
          {value:"million",label:"百万点时序",testID:"design-large"}]} />
      <Text style={note()}>{mode() === "editor" ? "配置保留在当前会话，可复制 JSON 或 TSX" :
        mode() === "network" ? "点击工序锁定选中节点" : "按可见宽度采样，统计使用原始读数"}</Text>
    </View>
    <If when={mode() === "editor"}>
      <PlotEditor testID="designer" initial={props.draft ?? base} onChange={props.onChange} />
    </If>
    <If when={mode() === "network"}><Dependencies /></If>
    <If when={mode() === "million"}><Million /></If>
  </View>;
}
