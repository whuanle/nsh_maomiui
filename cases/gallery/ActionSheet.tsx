import * as css from "./ActionSheet.css.ts";
import { signal } from "nsh";
import { ActionSheet, Button, Text, View, useI18n } from "maomi-ui";
import { ExampleCard, ExampleList, type ExampleProps } from "./ExampleCard";

export function ActionSheetExample(props: ExampleProps = {}) {
  const i18n = useI18n();
  const t = (zh: string, en: string) => i18n.locale().startsWith("zh") ? zh : en;
  const open = signal(false);
  const selected = signal("");
  return (
    <ExampleList testID="demo-ActionSheet">
      <ExampleCard title={["选择文件操作", "Select a file action"]}>
        {/* @demo */}
        <View style={css.row}>
          <Button label={t("文件操作", "File actions")} testID="open-actions" onPress={() => open.set(true)} />
          <ActionSheet title="report.csv" open={open()} onOpenChange={open.set} onSelect={id => { selected.set(id); open.set(false); }}
            items={[{ id: "preview", label: t("预览", "Preview") }, { id: "archive", label: t("归档", "Archive") }]} />
          <Text>{t("已选择", "Selected")} · {selected() || "—"}</Text>
        </View>
        {props.footer?.("ActionSheet")}
      </ExampleCard>
    </ExampleList>
  );
}
