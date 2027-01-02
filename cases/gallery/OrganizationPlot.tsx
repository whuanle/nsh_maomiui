import * as css from "./OrganizationPlot.css.ts";
import { signal } from "nsh";
import { Switch, Button, Text, View, useI18n } from "maomi-ui";
import { OrganizationPlot } from "maomi-ui-plot";
import { ExampleCard, ExampleList, type ExampleProps } from "./ExampleCard";

export function OrganizationPlotExample(props: ExampleProps = {}) {
  const i18n = useI18n();
  const t = (zh: string, en: string) => i18n.locale().startsWith("zh") ? zh : en;
  const folded = signal<string[]>([]);
  const root = () => ({
    key: "root", label: t("总部","HQ"), children: [
      { key: "group0", label: t("研发","R&D"), children: [
        { key: "a0", label: t("客户端","App") }, { key: "b0", label: t("服务端","API") },
      ] },
      { key: "group1", label: t("业务","Sales"), children: [
        { key: "a1", label: t("北区","North") }, { key: "b1", label: t("南区","South") },
      ] },
      { key: "group2", label: t("运营","Ops"), children: [
        { key: "a2", label: t("培训","Training") }, { key: "b2", label: t("客服","Support") },
      ] },
    ],
  });
  const branch = signal("group0");
  const include = signal(true);
  const collapsed = signal(["group0","group2"]);
  return (
    <ExampleList testID="demo-OrganizationPlot">
      <ExampleCard title={["展开部门查看团队", "Explore departments and teams"]}>
        {/* @demo */}
        <View style={css.sample}>
          <View style={css.row}>
            <Button size="small" testID="tree-collapse" label={t("折叠分支","Collapse branches")}
              onPress={() => folded.set(root().children.map(item => item.key))} />
            <Button size="small" testID="tree-restore" appearance="secondary" disabled={!folded().length}
              label={t("全部展开","Expand all")} onPress={() => folded.set([])} />
            <Text testID="tree-state" style={css.readout()}>{t("已折叠","Collapsed")} · {folded().length}</Text>
          </View>
          <OrganizationPlot testID="tree-graph" root={root()} height={314} collapsed={folded()} onCollapsedChange={folded.set}
            summary={t("选择父节点折叠或展开。用左右方向键查看路径。","Select a parent to toggle its children. Use the arrow keys to read paths.")} />
        </View>
        {props.footer?.("OrganizationPlot")}
      </ExampleCard>
      <ExampleCard title={["按部门查看直属团队", "Inspect direct reports by team"]}>
        {/* @demo */}
        <View style={css.sample}>
          <View style={css.row}>
            {root().children.map(d => <Button size="small" appearance="secondary" label={d.label}
              onPress={() => branch.set(d.key)} />)}
            <Button size="small" label={t("全部","All")} onPress={() => branch.set("")} />
          </View>
          <OrganizationPlot testID="OrgFocus" summary={t("按部门查看直属团队", "Inspect direct reports by team")}
            root={root().children.find(d => d.key===branch()) ?? root()} height={276} />
        </View>
        {props.footer?.("OrgFocus")}
      </ExampleCard>
      <ExampleCard title={["增设研发小组", "Add a new team"]}>
        {/* @demo */}
        <View style={css.sample}>
          <Switch label={t("测试","QA")} checked={include()} onChange={include.set} />
          <OrganizationPlot testID="OrgAppend" summary={t("增设研发小组", "Add a new team")}
            root={{...root(),children:root().children.map((d,i) => include() && i===0 ?
              {...d,children:[...d.children,{key:"extra",label:t("测试","QA")}]} : d)}}
            selected={include() ? "extra" : null} height={300} />
        </View>
        {props.footer?.("OrgAppend")}
      </ExampleCard>
      <ExampleCard title={["在部门节点汇总团队数", "Display team counts on parent nodes"]}>
        {/* @demo */}
        <View style={css.sample}>
          <OrganizationPlot testID="OrgCount" summary={t("在部门节点汇总团队数", "Display team counts on parent nodes")}
            root={{...root(),children:root().children.map(d => ({...d,label:d.label+" ("+d.children.length+")"}))}}
            collapsed={collapsed()} onCollapsedChange={collapsed.set} height={252} />
        </View>
        {props.footer?.("OrgCount")}
      </ExampleCard>
    </ExampleList>
  );
}
