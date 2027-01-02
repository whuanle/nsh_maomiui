import * as css from "./FishbonePlot.css.ts";
import { signal } from "nsh";
import { Switch, Button, Text, View, useI18n } from "maomi-ui";
import { FishbonePlot } from "maomi-ui-plot";
import { ExampleCard, ExampleList, type ExampleProps } from "./ExampleCard";

export function FishbonePlotExample(props: ExampleProps = {}) {
  const i18n = useI18n();
  const t = (zh: string, en: string) => i18n.locale().startsWith("zh") ? zh : en;
  const folded = signal<string[]>([]);
  const root = () => ({
    key: "root", label: t("延误","Delay"), children: [
      { key: "group0", label: t("物料","Materials"), children: [
        { key: "a0", label: t("缺货","Shortage") }, { key: "b0", label: t("到货晚","Late parts") },
      ] },
      { key: "group1", label: t("人员","Staff"), children: [
        { key: "a1", label: t("换班","Shifts") }, { key: "b1", label: t("培训","Training") },
      ] },
      { key: "group2", label: t("设备","Equipment"), children: [
        { key: "a2", label: t("故障","Faults") }, { key: "b2", label: t("检修","Service") },
      ] },
    ],
  });
  const branch = signal("group0");
  const include = signal(true);
  const facts = ["a0","b1","a2"];
  const checked = signal(true);
  return (
    <ExampleList testID="demo-FishbonePlot">
      <ExampleCard title={["分析交付延迟的可能原因", "Investigate delivery delays"]}>
        {/* @demo */}
        <View style={css.sample}>
          <View style={css.row}>
            <Button size="small" testID="tree-collapse" label={t("折叠分支","Collapse branches")}
              onPress={() => folded.set(root().children.map(item => item.key))} />
            <Button size="small" testID="tree-restore" appearance="secondary" disabled={!folded().length}
              label={t("全部展开","Expand all")} onPress={() => folded.set([])} />
            <Text testID="tree-state" style={css.readout()}>{t("已折叠","Collapsed")} · {folded().length}</Text>
          </View>
          <FishbonePlot testID="tree-graph" root={root()} height={314} collapsed={folded()} onCollapsedChange={folded.set}
            summary={t("选择父节点折叠或展开。用左右方向键查看路径。","Select a parent to toggle its children. Use the arrow keys to read paths.")} />
        </View>
        {props.footer?.("FishbonePlot")}
      </ExampleCard>
      <ExampleCard title={["单独排查物料原因", "Investigate material delays"]}>
        {/* @demo */}
        <View style={css.sample}>
          <View style={css.row}>
            {root().children.map(d => <Button size="small" appearance="secondary" label={d.label}
              onPress={() => branch.set(d.key)} />)}
            <Button size="small" label={t("全部","All")} onPress={() => branch.set("")} />
          </View>
          <FishbonePlot testID="CauseFocus" summary={t("单独排查物料原因", "Investigate material delays")}
            root={root().children.find(d => d.key===branch()) ?? root()} height={276} />
        </View>
        {props.footer?.("CauseFocus")}
      </ExampleCard>
      <ExampleCard title={["追加设备故障原因", "Extend equipment causes"]}>
        {/* @demo */}
        <View style={css.sample}>
          <Switch label={t("过热","Heat")} checked={include()} onChange={include.set} />
          <FishbonePlot testID="CauseAppend" summary={t("追加设备故障原因", "Extend equipment causes")}
            root={{...root(),children:root().children.map((d,i) => include() && i===2 ?
              {...d,children:[...d.children,{key:"extra",label:t("过热","Heat")}]} : d)}}
            selected={include() ? "extra" : null} height={300} />
        </View>
        {props.footer?.("CauseAppend")}
      </ExampleCard>
      <ExampleCard title={["按证据筛选已核实原因", "Keep only verified causes"]}>
        {/* @demo */}
        <View style={css.sample}>
          <Switch label={t("只看已核实项","Verified only")} checked={checked()} onChange={checked.set} />
          <FishbonePlot testID="CauseEvidence" summary={t("按证据筛选已核实原因", "Keep only verified causes")}
            root={{...root(),children:root().children.map(d => ({
              ...d,children:d.children.filter(child => !checked() || facts.includes(child.key)),
            }))}} height={246} />
        </View>
        {props.footer?.("CauseEvidence")}
      </ExampleCard>
    </ExampleList>
  );
}
