import * as css from "./Calendar.css.ts";
import { signal } from "nsh";
import { Calendar, Text, View, useI18n } from "maomi-ui";
import type { CalendarValue } from "maomi-ui";
import { ExampleCard, ExampleList, type ExampleProps } from "./ExampleCard";

export function CalendarExample(props: ExampleProps = {}) {
  const i18n = useI18n();
  const t = (zh: string, en: string) => i18n.locale().startsWith("zh") ? zh : en;
  const range = signal<CalendarValue>(["2026-12-07", "2026-12-10"]);
  return (
    <ExampleList testID="demo-Calendar">
      <ExampleCard title={["选择日期范围并禁用指定日期", "Range selection with an unavailable date"]}>
        {/* @demo */}
        <View style={css.field}>
          <Text>{t("12 月 16 日不可预订", "December 16 is unavailable")}</Text>
          <Calendar testID="calendar" selectRange firstDayOfWeek={1} min="2026-12-01" max="2026-12-31"
            value={range()} onChange={range.set} disabledDate={date => date === "2026-12-16"}
            accessibilityLabel={t("预订范围", "Reservation dates")} />
          <Text testID="calendar-range">{String(range() ?? "—")}</Text>
        </View>
        {props.footer?.("Calendar")}
      </ExampleCard>
    </ExampleList>
  );
}
