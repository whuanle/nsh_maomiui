import { signal, Text, token, View } from "nsh";
import { Calendar, type CalendarValue } from "../../src/framework";

export function CalendarDemo() {
  const dates = signal<CalendarValue>(["2026-12-07", "2026-12-10"]);
  const summary = () => {
    const range = dates();
    return Array.isArray(range) ? range.join(" 至 ") : "请选择日期范围";
  };
  return (
    <View style={{ gap: 14, alignItems: "center" }}>
      <Calendar accessibilityLabel="预订日期" selectRange firstDayOfWeek={1}
        value={dates()} onChange={dates.set} />
      <Text style={{ color: token("foreground") }}>{summary()}</Text>
    </View>
  );
}
