import * as css from "./MindMapPlot.css.ts";
import { signal } from "nsh";
import { Switch, Button, Text, View, useI18n } from "maomi-ui";
import { MindMapPlot } from "maomi-ui-plot";
import { ExampleCard, ExampleList, type ExampleProps } from "./ExampleCard";

export function MindMapPlotExample(props: ExampleProps = {}) {
  const i18n = useI18n();
  const t = (zh: string, en: string) => i18n.locale().startsWith("zh") ? zh : en;
  const folded = signal<string[]>([]);
  const root = () => ({
    key: "root", label: t("发布","Launch"), children: [
      { key: "group0", label: t("产品","Product"), children: [
        { key: "a0", label: t("范围","Scope") }, { key: "b0", label: t("定价","Pricing") },
      ] },
      { key: "group1", label: t("设计","Design"), children: [
        { key: "a1", label: t("文案","Copy") }, { key: "b1", label: t("插图","Art") },
      ] },
      { key: "group2", label: t("上线","Release"), children: [
        { key: "a2", label: t("验收","Review") }, { key: "b2", label: t("灰度","Rollout") },
      ] },
    ],
  });
  const branch = signal("group0");
  const include = signal(true);
  const task = signal("a1");
  const assignments: Record<string,string> = {a0:"Li",b0:"Wu",a1:"Zhou",b1:"Liu",a2:"Sun",b2:"Xu"};
  return (
    <ExampleList testID="demo-MindMapPlot">
      <ExampleCard title={["拆解一次产品发布", "Plan a product launch"]}>
        {/* @demo */}
        <View style={css.sample}>
          <View style={css.row}>
            <Button size="small" testID="tree-collapse" label={t("折叠分支","Collapse branches")}
              onPress={() => folded.set(root().children.map(item => item.key))} />
            <Button size="small" testID="tree-restore" appearance="secondary" disabled={!folded().length}
              label={t("全部展开","Expand all")} onPress={() => folded.set([])} />
            <Text testID="tree-state" style={css.readout()}>{t("已折叠","Collapsed")} · {folded().length}</Text>
          </View>
          <MindMapPlot testID="tree-graph" root={root()} height={314} collapsed={folded()} onCollapsedChange={folded.set}
            summary={t("选择父节点折叠或展开。用左右方向键查看路径。","Select a parent to toggle its children. Use the arrow keys to read paths.")} />
        </View>
        {props.footer?.("MindMapPlot")}
      </ExampleCard>
      <ExampleCard title={["聚焦产品分支", "Focus on the product branch"]}>
        {/* @demo */}
        <View style={css.sample}>
          <View style={css.row}>
            {root().children.map(d => <Button size="small" appearance="secondary" label={d.label}
              onPress={() => branch.set(d.key)} />)}
            <Button size="small" label={t("全部","All")} onPress={() => branch.set("")} />
          </View>
          <MindMapPlot testID="MindFocus" summary={t("聚焦产品分支", "Focus on the product branch")}
            root={root().children.find(d => d.key===branch()) ?? root()} height={276} />
        </View>
        {props.footer?.("MindFocus")}
      </ExampleCard>
      <ExampleCard title={["动态加入上线任务", "Insert a release task"]}>
        {/* @demo */}
        <View style={css.sample}>
          <Switch label={t("复盘","Debrief")} checked={include()} onChange={include.set} />
          <MindMapPlot testID="MindAppend" summary={t("动态加入上线任务", "Insert a release task")}
            root={{...root(),children:root().children.map((d,i) => include() && i===2 ?
              {...d,children:[...d.children,{key:"extra",label:t("复盘","Debrief")}]} : d)}}
            selected={include() ? "extra" : null} height={300} />
        </View>
        {props.footer?.("MindAppend")}
      </ExampleCard>
      <ExampleCard title={["点选任务查看负责人", "Look up a task owner"]}>
        {/* @demo */}
        <View style={css.sample}>
          <MindMapPlot testID="MindTasks" summary={t("点选任务查看负责人", "Look up a task owner")}
            root={root()} selected={task()} onSelect={task.set} height={260} />
          <Text>{t("负责人","Owner")} · {assignments[task()] ?? t("请选择末级任务","Select a task")}</Text>
        </View>
        {props.footer?.("MindTasks")}
      </ExampleCard>
    </ExampleList>
  );
}
