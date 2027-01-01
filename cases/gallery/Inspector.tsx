import * as css from "./Inspector.css.ts";
import { signal } from "nsh";
import { Button, Inspector, Text, TextField, View, useI18n } from "maomi-ui";
import { ExampleCard, ExampleList, type ExampleProps } from "./ExampleCard";

export function InspectorExample(props: ExampleProps = {}) {
  const i18n = useI18n();
  const t = (zh: string, en: string) => i18n.locale().startsWith("zh") ? zh : en;
  const name = signal("report.csv");
  return (
    <ExampleList testID="demo-Inspector">
      <ExampleCard title={["查看并修改文件属性", "View and edit file properties"]}>
        {/* @demo */}
        <View style={css.row}>
          <Inspector testID="file-inspector" title={t("文件属性", "File properties")} width={320}
            actions={<Button appearance="secondary" label={t("还原", "Revert")} onPress={() => name.set("report.csv")} />}>
            <TextField label={t("名称", "Name")} value={name()} onChange={name.set} />
            <Text style={css.note()}>/exports/{name()}</Text>
          </Inspector>
        </View>
        {props.footer?.("Inspector")}
      </ExampleCard>
    </ExampleList>
  );
}
