import { signal, Text, token, View } from "nsh";
import {
  Calendar as BaseCalendar, DatePicker as BaseDatePicker, TimeField as BaseTimeField,
  type CalendarEntry, type CalendarValue, type DateMatcher, type HourCycle, type OpenChangeReason, type TimePrecision,
} from "nsh/base";
import { controlledDisplay, fieldFeedback, stringField, type FieldProps } from "./field-feedback";
import { formatCalendarDate, useI18n, type I18n } from "./i18n";
import { typography, useTheme } from "./theme";
import { availableWidth } from "./layout";

export type { CalendarValue };

export interface TimeFieldProps extends FieldProps {
  value?: string | null;
  defaultValue?: string;
  min?: string;
  max?: string;
  precision?: TimePrecision;
  hourCycle?: HourCycle;
  onChange?: (value: string) => void;
}

export function TimeField(props: TimeFieldProps) {
  const theme = useTheme();
  const field = fieldFeedback(props);
  const initial = () => props.min ?? (props.precision === "second" ? "00:00:00" : "00:00");
  const { change, displayed } = stringField(props, initial);
  return (
    <View style={{ gap: 4 }}>
      <BaseTimeField
        testID={props.testID} disabled={props.disabled}
        value={displayed()}
        min={props.min} max={props.max} precision={props.precision} hourCycle={props.hourCycle}
        accessibilityLabel={props.accessibilityLabel}
        accessibilityState={field.state()} accessibilityDescribedBy={field.describedBy()}
        onChange={({ value }) => {
          if (props.disabled) return;
          change(value);
        }}
        style={{
          flexDirection: "row", alignItems: "center", paddingHorizontal: theme.metrics.paddingX.medium,
          height: theme.metrics.control.medium, borderRadius: token("radius"), borderWidth: 1,
          borderColor: field.border(), backgroundColor: token("card"),
        }}
        disabledStyle={{ opacity: 0.5 }}
        segmentClass="text-foreground focus:bg-primary focus:text-primary-foreground"
        segmentStyle={{ ...typography.body, paddingHorizontal: 4, borderRadius: 4 }}
        separatorStyle={{ ...typography.body, color: token("foreground") }}
      />
      {field.message()}
    </View>
  );
}

export interface CalendarProps extends FieldProps {
  value?: CalendarValue;
  defaultValue?: CalendarValue;
  onChange?: (value: CalendarValue) => void;
  onChangeStart?: (value: CalendarValue) => void;
  selectRange?: boolean;
  min?: string;
  max?: string;
  disabledDate?: (date: string) => boolean;
  firstDayOfWeek?: number;
  yearRange?: [number, number];
}

export interface DatePickerProps extends CalendarProps {
  placeholder?: string;
  cleanable?: boolean;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean, reason: OpenChangeReason) => void;
}

function itemLabel(item: CalendarEntry, i18n: I18n) {
  const zh = i18n.locale().startsWith("zh");
  switch (item.kind) {
    case "previous": return "‹";
    case "next": return "›";
    case "weekday": return zh ? "日一二三四五六"[item.value]
      : i18n.formatDate(Date.UTC(2026, 0, 4 + item.value), { weekday: "short", timeZone: "UTC" });
    case "monthToggle":
    case "month": return zh ? `${item.value}月`
      : i18n.formatDate(Date.UTC(2026, item.value - 1, 1), { month: "short", timeZone: "UTC" });
    default: return String(item.value);
  }
}

const itemClass = "group grow rounded hover:bg-accent data-range-preview-middle:bg-accent selected:bg-primary disabled:opacity-40 focus-visible:border-ring border border-transparent";

function calendarState(props: CalendarProps) {
  const theme = useTheme();
  const i18n = useI18n();
  const draft = signal<CalendarValue>(props.defaultValue ?? null);
  const value = () => props.value === undefined ? draft() : props.value;
  const display = controlledDisplay(value);
  const unavailable = (date: string) => !!(props.disabled || (props.min && date < props.min)
    || (props.max && date > props.max) || props.disabledDate?.(date));
  // Prefer synchronous native bounds. An arbitrary predicate is queried on the next host turn.
  function matcher(): DateMatcher | null {
    if (props.disabled) return [0, 1, 2, 3, 4, 5, 6];
    const { min, max, disabledDate } = props;
    if (disabledDate) return (date) => !!((min && date < min) || (max && date > max) || disabledDate(date));
    return min || max ? { before: min, after: max } : null;
  }
  function change(next: CalendarValue, start = false) {
    const dates = Array.isArray(next) ? next : [next];
    if (props.disabled || dates.some((date) => date && unavailable(date))) return;
    if (start) {
      props.onChangeStart?.(next);
      return;
    }
    if (props.value === undefined) draft.set(next);
    props.onChange?.(next);
    display.reconcile(next);
  }
  function renderItem(item: CalendarEntry) {
    return (
      <View style={{ height: theme.metrics.control.medium, justifyContent: "center", alignItems: "center" }}>
        <Text class="text-foreground group-data-outside:text-muted-foreground group-selected:text-primary-foreground"
          style={{ ...typography.body, fontWeight: item.today ? "700" : "400" }}>
          {itemLabel(item, i18n)}
        </Text>
      </View>
    );
  }
  return {
    value, displayed: display.displayed, i18n, theme, matcher, change, renderItem, field: fieldFeedback(props),
    width: () => Math.max(252, 7 * (theme.metrics.control.medium + 4)),
  };
}

export function Calendar(props: CalendarProps) {
  const { field, i18n, displayed, matcher, change, renderItem, width } = calendarState(props);
  return (
    <View style={{ gap: 4 }}>
      <BaseCalendar
        testID={props.testID} value={displayed()} range={props.selectRange}
        firstDayOfWeek={props.firstDayOfWeek} yearRange={props.yearRange} disabledMatcher={matcher()}
        accessibilityLabel={props.accessibilityLabel} accessibilityDescribedBy={field.describedBy()}
        accessibilityState={field.state()} focusable={props.disabled ? false : undefined}
        previousAccessibilityLabel={i18n.t("date.previous")} nextAccessibilityLabel={i18n.t("date.next")}
        onChange={({ value }) => change(value)} onChangeStart={({ value }) => change(value, true)}
        itemClass={itemClass} renderItem={renderItem}
        style={{
          width: width() + 18, maxWidth: "100%", padding: 8, borderWidth: 1, borderColor: field.border(),
          backgroundColor: token("card"), borderRadius: token("radius"), pointerEvents: props.disabled ? "none" : "auto",
        }}
      />
      {field.message()}
    </View>
  );
}

export function DatePicker(props: DatePickerProps) {
  const { field, i18n, theme, value, displayed, matcher, change, renderItem, width } = calendarState(props);
  const draftOpen = signal(props.defaultOpen ?? false);
  const open = () => !props.disabled && (props.open ?? draftOpen());
  const title = () => {
    const current = value();
    const dates = Array.isArray(current) ? current : [current];
    return dates.map((date) => date ? formatCalendarDate(i18n, new Date(date)) : "").filter(Boolean).join(" – ")
      || props.placeholder || i18n.t("date.choose");
  };
  return (
    <View style={{ gap: 4 }}>
      <BaseDatePicker
        testID={props.testID} value={displayed()} range={props.selectRange} open={open()}
        disabled={props.disabled} cleanable={props.cleanable}
        firstDayOfWeek={props.firstDayOfWeek} yearRange={props.yearRange} disabledMatcher={matcher()}
        accessibilityLabel={props.accessibilityLabel ?? i18n.t("date.choose")}
        accessibilityState={field.state()} accessibilityDescribedBy={field.describedBy()}
        previousAccessibilityLabel={i18n.t("date.previous")} nextAccessibilityLabel={i18n.t("date.next")}
        clearButtonAccessibilityLabel={i18n.t("date.clear")}
        onChange={({ value }) => change(value)} onChangeStart={({ value }) => change(value, true)}
        onOpenChange={({ open, reason }) => {
          if (open && props.disabled) return;
          if (props.open === undefined) draftOpen.set(open);
          props.onOpenChange?.(open, reason);
        }}
        itemClass={itemClass} renderItem={renderItem}
        offset={4} margin={8} calendarStyle={{ width: Math.min(width(), availableWidth(17)) }}
        popupStyle={{ backgroundColor: token("popover"), borderRadius: token("radius"), borderColor: token("border"), borderWidth: 1, padding: 8 }}
        style={{ flexDirection: "row", alignItems: "center" }}
        focusVisibleStyle={{ outlineStyle: "solid", outlineWidth: 2, outlineColor: token("ring") }}
        disabledStyle={{ opacity: 0.5 }}
        clearButton={<Text style={{ ...typography.subtitle, color: token("foreground") }}>×</Text>}
        clearButtonStyle={{ width: theme.metrics.control.medium, height: theme.metrics.control.medium, justifyContent: "center", alignItems: "center" }}
        trigger={
          <View style={{
            flex: 1, height: theme.metrics.control.medium, paddingHorizontal: theme.metrics.paddingX.medium,
            flexDirection: "row", alignItems: "center", gap: 6, borderRadius: token("radius"), borderWidth: 1,
            borderColor: open() ? token("ring") : field.border(), backgroundColor: token("card"),
          }}>
            <Text style={{ flex: 1, ...typography.body, color: token(value() ? "foreground" : "muted-foreground") }}>{title()}</Text>
            <Text style={{ color: token("foreground") }}>▾</Text>
          </View>
        }
      />
      {field.message()}
    </View>
  );
}
