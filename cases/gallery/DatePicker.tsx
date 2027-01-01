import * as css from "./DatePicker.css.ts";
import { signal } from "nsh";
import { DatePicker, Text, View, useI18n } from "maomi-ui";
import type { CalendarValue } from "maomi-ui";
import { ExampleCard, ExampleList, type ExampleProps } from "./ExampleCard";

export function DatePickerExample(props: ExampleProps = {}) {
  const i18n = useI18n();
  const t = (zh: string, en: string) => i18n.locale().startsWith("zh") ? zh : en;
  const date = signal<CalendarValue>("2026-11-16");
  return (
    <ExampleList testID="demo-DatePicker">
      <ExampleCard title={["选择与清除交付日", "Select and clear a due date"]}>
        {/* @demo */}
        <View style={css.field}>
          <DatePicker testID="date" cleanable value={date()} onChange={date.set}
            accessibilityLabel={t("交付日", "Due date")} min="2026-11-10" max="2026-11-25" />
          <Text>{t("交付日", "Delivery date")} · {String(date() ?? "—")}</Text>
        </View>
        {props.footer?.("DatePicker")}
      </ExampleCard>
    </ExampleList>
  );
}
