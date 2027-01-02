import * as css from "./DendrogramPlot.css.ts";
import { signal } from "nsh";
import { Switch, Button, Text, View, useI18n } from "maomi-ui";
import { DendrogramPlot } from "maomi-ui-plot";
import { ExampleCard, ExampleList, type ExampleProps } from "./ExampleCard";

export function DendrogramPlotExample(props: ExampleProps = {}) {
  const i18n = useI18n();
  const t = (zh: string, en: string) => i18n.locale().startsWith("zh") ? zh : en;
  const folded = signal<string[]>([]);
  const root = () => ({
    key: "root", label: t("植物","Plants"), children: [
      { key: "group0", label: t("乔木","Trees"), children: [
        { key: "a0", label: t("银杏","Ginkgo") }, { key: "b0", label: t("雪松","Cedar") },
      ] },
      { key: "group1", label: t("灌木","Shrubs"), children: [
        { key: "a1", label: t("栀子","Gardenia") }, { key: "b1", label: t("杜鹃","Azalea") },
      ] },
      { key: "group2", label: t("草本","Herbs"), children: [
        { key: "a2", label: t("薄荷","Mint") }, { key: "b2", label: t("罗勒","Basil") },
      ] },
    ],
  });
  const branch = signal("group0");
  const include = signal(true);
  const simple = signal(true);
  return (
    <ExampleList testID="demo-DendrogramPlot">
      <ExampleCard title={["观察样本的分类层级", "Explore a classification tree"]}>
        {/* @demo */}
        <View style={css.sample}>
          <View style={css.row}>
            <Button size="small" testID="tree-collapse" label={t("折叠分支","Collapse branches")}
              onPress={() => folded.set(root().children.map(item => item.key))} />
            <Button size="small" testID="tree-restore" appearance="secondary" disabled={!folded().length}
              label={t("全部展开","Expand all")} onPress={() => folded.set([])} />
            <Text testID="tree-state" style={css.readout()}>{t("已折叠","Collapsed")} · {folded().length}</Text>
          </View>
          <DendrogramPlot testID="tree-graph" root={root()} height={314} collapsed={folded()} onCollapsedChange={folded.set}
            summary={t("选择父节点折叠或展开。用左右方向键查看路径。","Select a parent to toggle its children. Use the arrow keys to read paths.")} />
        </View>
        {props.footer?.("DendrogramPlot")}
      </ExampleCard>
      <ExampleCard title={["按分类查看物种", "Focus on one taxonomic group"]}>
        {/* @demo */}
        <View style={css.sample}>
          <View style={css.row}>
            {root().children.map(d => <Button size="small" appearance="secondary" label={d.label}
              onPress={() => branch.set(d.key)} />)}
            <Button size="small" label={t("全部","All")} onPress={() => branch.set("")} />
          </View>
          <DendrogramPlot testID="TaxonFocus" summary={t("按分类查看物种", "Focus on one taxonomic group")}
            root={root().children.find(d => d.key===branch()) ?? root()} height={276} />
        </View>
        {props.footer?.("TaxonFocus")}
      </ExampleCard>
      <ExampleCard title={["添加分类叶节点", "Add a species to a group"]}>
        {/* @demo */}
        <View style={css.sample}>
          <Switch label={t("松树","Pine")} checked={include()} onChange={include.set} />
          <DendrogramPlot testID="TaxonAppend" summary={t("添加分类叶节点", "Add a species to a group")}
            root={{...root(),children:root().children.map((d,i) => include() && i===0 ?
              {...d,children:[...d.children,{key:"extra",label:t("松树","Pine")}]} : d)}}
            selected={include() ? "extra" : null} height={300} />
        </View>
        {props.footer?.("TaxonAppend")}
      </ExampleCard>
      <ExampleCard title={["切换物种和分类层级", "Switch between species and categories"]}>
        {/* @demo */}
        <View style={css.sample}>
          <Switch label={t("只看分类","Categories only")} checked={simple()} onChange={simple.set} />
          <DendrogramPlot testID="TaxonDepth" summary={t("切换物种和分类层级", "Switch between species and categories")}
            root={{...root(), children:root().children.map(d => simple() ? {key:d.key,label:d.label} : d)}} />
        </View>
        {props.footer?.("TaxonDepth")}
      </ExampleCard>
    </ExampleList>
  );
}
