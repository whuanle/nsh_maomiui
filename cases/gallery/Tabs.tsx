import * as css from "./Tabs.css.ts";
import { signal } from "nsh";
import { Tabs, Text, TextField, View, useI18n } from "maomi-ui";
import { ExampleCard, ExampleList, type ExampleProps } from "./ExampleCard";

export function TabsExample(props: ExampleProps = {}) {
  const i18n = useI18n();
  const t = (zh: string, en: string) => i18n.locale().startsWith("zh") ? zh : en;
  const selected = signal("edit");
  const text = signal("Maomi UI");
  return (
    <ExampleList testID="demo-Tabs">
      <ExampleCard title={["切换面板并保留草稿", "Keep a draft while switching tabs"]}>
        {/* @demo */}
        <View style={css.field}>
          <Tabs testID="result-tabs" value={selected()} onValueChange={selected.set}
            accessibilityLabel={t("文档视图", "Document view")} options={[
              { key: "edit", label: t("编辑", "Edit") }, { key: "preview", label: t("预览", "Preview") },
            ]} />
          <If when={selected() === "edit"} else={<Text testID="tab-preview">{text()}</Text>}>
            <TextField testID="tab-draft" value={text()} onChange={text.set} />
          </If>
        </View>
        {props.footer?.("Tabs")}
      </ExampleCard>
    </ExampleList>
  );
}
