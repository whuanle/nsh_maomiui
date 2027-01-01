import * as css from "./TimeField.css.ts";
import { signal } from "nsh";
import { Text, TimeField, View, useI18n } from "maomi-ui";
import { ExampleCard, ExampleList, type ExampleProps } from "./ExampleCard";

export function TimeFieldExample(props: ExampleProps = {}) {
  const i18n = useI18n();
  const t = (zh: string, en: string) => i18n.locale().startsWith("zh") ? zh : en;
  const time = signal<string | null>("09:30");
  return (
    <ExampleList testID="demo-TimeField">
      <ExampleCard title={["限定预约时间", "Restrict booking hours"]}>
        {/* @demo */}
        <View style={css.field}>
          <Text>{t("可预约时间", "Available hours")} · 08:00 – 18:00</Text>
          <TimeField testID="time" min="08:00" max="18:00" value={time()} onChange={time.set}
            accessibilityLabel={t("开始时间", "Start time")} />
          <Text>{t("已选时间", "Selected time")} · {time() ?? "—"}</Text>
        </View>
        {props.footer?.("TimeField")}
      </ExampleCard>
    </ExampleList>
  );
}
