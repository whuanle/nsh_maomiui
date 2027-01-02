import * as css from "./IndentedTreePlot.css.ts";
import { signal } from "nsh";
import { Switch, Button, Text, View, useI18n } from "maomi-ui";
import { IndentedTreePlot } from "maomi-ui-plot";
import { ExampleCard, ExampleList, type ExampleProps } from "./ExampleCard";

export function IndentedTreePlotExample(props: ExampleProps = {}) {
  const i18n = useI18n();
  const t = (zh: string, en: string) => i18n.locale().startsWith("zh") ? zh : en;
  const folded = signal<string[]>([]);
  const root = () => ({
    key: "root", label: t("项目","Project"), children: [
      { key: "group0", label: t("源码","Source"), children: [
        { key: "a0", label: t("页面","Views") }, { key: "b0", label: t("状态","State") },
      ] },
      { key: "group1", label: t("文档","Docs"), children: [
        { key: "a1", label: t("使用指南","Guide") }, { key: "b1", label: t("变更记录","Changes") },
      ] },
      { key: "group2", label: t("资源","Assets"), children: [
        { key: "a2", label: t("图片","Images") }, { key: "b2", label: t("样式","Styles") },
      ] },
    ],
  });
  const branch = signal("group0");
  const include = signal(true);
  const opened = signal("group1");
  return (
    <ExampleList testID="demo-IndentedTreePlot">
      <ExampleCard title={["查看项目文件层级", "Inspect a project hierarchy"]}>
        {/* @demo */}
        <View style={css.sample}>
          <View style={css.row}>
            <Button size="small" testID="tree-collapse" label={t("折叠分支","Collapse branches")}
              onPress={() => folded.set(root().children.map(item => item.key))} />
            <Button size="small" testID="tree-restore" appearance="secondary" disabled={!folded().length}
              label={t("全部展开","Expand all")} onPress={() => folded.set([])} />
            <Text testID="tree-state" style={css.readout()}>{t("已折叠","Collapsed")} · {folded().length}</Text>
          </View>
          <IndentedTreePlot testID="tree-graph" root={root()} height={364} collapsed={folded()} onCollapsedChange={folded.set}
            summary={t("选择父节点折叠或展开。用左右方向键查看路径。","Select a parent to toggle its children. Use the arrow keys to read paths.")} />
        </View>
        {props.footer?.("IndentedTreePlot")}
      </ExampleCard>
      <ExampleCard title={["打开子目录并返回根目录", "Enter a directory and go back"]}>
        {/* @demo */}
        <View style={css.sample}>
          <View style={css.row}>
            {root().children.map(d => <Button size="small" appearance="secondary" label={d.label}
              onPress={() => branch.set(d.key)} />)}
            <Button size="small" label={t("全部","All")} onPress={() => branch.set("")} />
          </View>
          <IndentedTreePlot testID="FolderFocus" summary={t("打开子目录并返回根目录", "Enter a directory and go back")}
            root={root().children.find(d => d.key===branch()) ?? root()} height={276} />
        </View>
        {props.footer?.("FolderFocus")}
      </ExampleCard>
      <ExampleCard title={["动态挂载资源文件", "Mount a new asset"]}>
        {/* @demo */}
        <View style={css.sample}>
          <Switch label={t("字体","Fonts")} checked={include()} onChange={include.set} />
          <IndentedTreePlot testID="FolderAppend" summary={t("动态挂载资源文件", "Mount a new asset")}
            root={{...root(),children:root().children.map((d,i) => include() && i===2 ?
              {...d,children:[...d.children,{key:"extra",label:t("字体","Fonts")}]} : d)}}
            selected={include() ? "extra" : null} height={300} />
        </View>
        {props.footer?.("FolderAppend")}
      </ExampleCard>
      <ExampleCard title={["一次仅展开一个目录", "Expand one folder at a time"]}>
        {/* @demo */}
        <View style={css.sample}>
          <IndentedTreePlot testID="FolderExpand" summary={t("一次仅展开一个目录", "Expand one folder at a time")}
            root={root()} height={246} collapsed={root().children.filter(d => d.key!==opened()).map(d => d.key)}
            onSelect={key => { if (key.startsWith("group")) opened.set(key); }} />
        </View>
        {props.footer?.("FolderExpand")}
      </ExampleCard>
    </ExampleList>
  );
}
