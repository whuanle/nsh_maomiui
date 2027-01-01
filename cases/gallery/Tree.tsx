import * as css from "./Tree.css.ts";
import { signal } from "nsh";
import { Text, Tree, View, useI18n } from "maomi-ui";
import { ExampleCard, ExampleList, type ExampleProps } from "./ExampleCard";

export function TreeExample(props: ExampleProps = {}) {
  const i18n = useI18n();
  const t = (zh: string, en: string) => i18n.locale().startsWith("zh") ? zh : en;
  const selected = signal<string | null>("src");
  return (
    <ExampleList testID="demo-Tree">
      <ExampleCard title={["展开目录与选择节点", "Expand folders and select an item"]}>
        {/* @demo */}
        <View style={css.field}>
          <Tree testID="file-tree" defaultExpandedKeys={["src"]} selectedKey={selected()} onSelectionChange={selected.set}
            style={css.tree} accessibilityLabel={t("项目文件", "Project files")} items={[
              { id: "src", label: "src", children: [{ id: "app", label: "App.tsx" }, { id: "theme", label: "theme.json" }] },
              { id: "docs", label: "docs", children: [{ id: "readme", label: "README.md" }] },
              { id: "build", label: "build", disabled: true },
            ]} />
          <Text testID="tree-selection">{t("选中节点", "Selected node")} · {selected() ?? "—"}</Text>
        </View>
        {props.footer?.("Tree")}
      </ExampleCard>
    </ExampleList>
  );
}
