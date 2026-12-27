import { bindControl } from "../forms/form-binding";
import { useComponentStyles } from "../design/component-styles";
import { tw, focusRing } from "../design/tailwind";
import { signal, Text, token, View } from "nsh";
import {
  Calendar as BaseCalendar, DatePicker as BaseDatePicker, TimeField as BaseTimeField,
  type CalendarEntry, type CalendarValue, type DateMatcher, type HourCycle, type OpenChangeReason, type TimePrecision,
} from "nsh/base";
import { controlledDisplay, fieldFeedback, fieldSurface, stringField, type FieldAppearance, type FieldProps } from "./field-feedback";
import { componentPalette } from "../design/variants";
import { formatCalendarDate, useI18n, type I18n } from "../design/i18n";
import { typography, useTheme } from "../design/theme";
import { availableWidth } from "../layout/layout";

export type { CalendarValue };

export interface TimeFieldProps extends FieldProps, FieldAppearance {
  segmentClass?: string;
  separatorClass?: string;
  value?: string | null;
  defaultValue?: string;
  min?: string;
  max?: string;
  precision?: TimePrecision;
  hourCycle?: HourCycle;
  onChange?: (value: string) => void;
}

export function TimeField(source: TimeFieldProps) {
  const props = bindControl(useComponentStyles("TimeField", source, "segmentClass", "separatorClass", "errorClass"), source.min ?? (source.precision === "second" ? "00:00:00" : "00:00"));
  const theme = useTheme();
  const field = fieldFeedback(props);
  const initial = () => props.min ?? (props.precision === "second" ? "00:00:00" : "00:00");
  const { change, displayed } = stringField(props, initial);
  const focus = () => {
    if (!props.color) return "focus:bg-primary focus:text-primary-foreground";
    const palette = componentPalette(props.color, theme.appearance === "highContrast");
    return `focus:bg-[${palette.ink}] focus:text-[${palette.onSolid}]`;
  };
  return (
    <View onFocusOut={props.onBlur} style={{ gap: 4 }}>
      <BaseTimeField ref={node => props.fieldRef?.(node)}
        class={tw(props, "disabled:opacity-50!")}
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
          flexDirection: "row", alignItems: "center", paddingHorizontal: theme.metrics.paddingX[props.size ?? "medium"],
          height: theme.metrics.control[props.size ?? "medium"], ...fieldSurface(props, theme.appearance === "highContrast"),
        }}
        segmentClass={tw(props.segmentClass, "text-foreground " + focus())}
        segmentStyle={{ ...typography.body, paddingHorizontal: 4, borderRadius: 4 }}
        separatorClass={tw(props.separatorClass)} separatorStyle={{ ...typography.body, color: token("foreground") }}
      />
      {field.message()}
    </View>
  );
}

export interface CalendarProps extends FieldProps, FieldAppearance {
  itemClass?: string;
  labelClass?: string;
  headerClass?: string;
  bodyClass?: string;
  rowClass?: string;
  monthClass?: string;
  numberOfMonths?: 1 | 2;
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
  triggerClass?: string;
  triggerLabelClass?: string;
  arrowClass?: string;
  formatValue?: (date: string) => string;
  popupClass?: string;
  calendarClass?: string;
  clearButtonClass?: string;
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

const dayClasses = "group grow rounded hover:bg-accent data-range-preview-middle:bg-accent disabled:opacity-40 focus-visible:border-ring border border-transparent";

function calendarState(props: CalendarProps) {
  const theme = useTheme();
  const i18n = useI18n();
  const draft = signal<CalendarValue>(props.defaultValue ?? null);
  const value = () => props.value === undefined ? draft() : props.value;
  const display = controlledDisplay(value);
  const dayHeight = () => theme.metrics.control[props.size ?? "medium"];
  const monthWidth = () => Math.max(252, 7 * (dayHeight() + 4));
  const months = () => props.numberOfMonths === 2 && availableWidth(17) >= monthWidth() * 2 + 8 ? 2 : 1;
  const palette = () => componentPalette(props.color ?? "primary", theme.appearance === "highContrast");
  const itemClass = () => tw(props.itemClass, dayClasses +
    (props.color ? ` selected:bg-[${palette().ink}]!` : " selected:bg-primary!"));
  const labelClass = () => tw(props.labelClass, "text-foreground group-data-outside:text-muted-foreground " +
    (props.color ? `group-selected:text-[${palette().onSolid}]` : "group-selected:text-primary-foreground"));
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
      <View style={{ height: dayHeight(), justifyContent: "center", alignItems: "center" }}>
        <Text class={labelClass()}
          style={{ ...typography.body, fontWeight: item.today ? "700" : "400" }}>
          {itemLabel(item, i18n)}
        </Text>
      </View>
    );
  }
  return {
    value, displayed: display.displayed, i18n, theme, matcher, change, renderItem, field: fieldFeedback(props),
    itemClass, months, width: () => months() === 2 ? 2 * monthWidth() + 8 : monthWidth(),
  };
}

export function Calendar(source: CalendarProps) {
  const props = bindControl(useComponentStyles("Calendar", source,
    "itemClass", "labelClass", "headerClass", "bodyClass", "rowClass", "monthClass", "errorClass"), null);
  const { field, i18n, displayed, matcher, change, renderItem, width, months, itemClass, theme } = calendarState(props);
  return (
    <View onFocusOut={props.onBlur} style={{ gap: 4 }}>
      <BaseCalendar ref={node => props.fieldRef?.(node)}
        class={tw(props)}
        testID={props.testID} value={displayed()} range={props.selectRange}
        firstDayOfWeek={props.firstDayOfWeek} yearRange={props.yearRange} disabledMatcher={matcher()}
        accessibilityLabel={props.accessibilityLabel} accessibilityDescribedBy={field.describedBy()}
        accessibilityState={field.state()} focusable={props.disabled ? false : undefined}
        previousAccessibilityLabel={i18n.t("date.previous")} nextAccessibilityLabel={i18n.t("date.next")}
        onChange={({ value }) => change(value)} onChangeStart={({ value }) => change(value, true)}
        headerClass={tw(props.headerClass)} bodyClass={tw(props.bodyClass)}
        monthClass={tw(props.monthClass)} rowClass={tw(props.rowClass)}
        numberOfMonths={months()} itemClass={itemClass()} renderItem={renderItem}
        style={{
          width: width() + 18, maxWidth: "100%", padding: 8,
          ...fieldSurface(props, theme.appearance === "highContrast"), pointerEvents: props.disabled ? "none" : "auto",
        }}
      />
      {field.message()}
    </View>
  );
}

export function DatePicker(source: DatePickerProps) {
  const props = bindControl(useComponentStyles("DatePicker", source,
    "triggerClass", "triggerLabelClass", "arrowClass", "popupClass", "calendarClass", "clearButtonClass", "itemClass", "labelClass", "headerClass", "bodyClass", "rowClass", "monthClass", "errorClass"), null);
  const { field, i18n, theme, value, displayed, matcher, change, renderItem, width, months, itemClass } = calendarState(props);
  const draftOpen = signal(props.defaultOpen ?? false);
  const open = () => !props.disabled && (props.open ?? draftOpen());
  const title = () => {
    const current = value();
    const dates = Array.isArray(current) ? current : [current];
    return dates.map((date) => date ? props.formatValue?.(date) ?? formatCalendarDate(i18n, new Date(date)) : "").filter(Boolean).join(" – ")
      || props.placeholder || i18n.t("date.choose");
  };
  return (
    <View onFocusOut={props.onBlur} style={{ gap: 4 }}>
      <BaseDatePicker ref={node => props.fieldRef?.(node)}
        class={tw(props, focusRing + " disabled:opacity-50!")}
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
        headerClass={tw(props.headerClass)} bodyClass={tw(props.bodyClass)}
        monthClass={tw(props.monthClass)} rowClass={tw(props.rowClass)}
        numberOfMonths={months()} itemClass={itemClass()} renderItem={renderItem}
        offset={4} margin={8} calendarClass={tw(props.calendarClass)} calendarStyle={{ width: Math.min(width(), availableWidth(17)) }}
        popupClass={tw(props.popupClass)} popupStyle={{ backgroundColor: token("popover"), borderRadius: token("radius"), borderColor: token("border"), borderWidth: 1, padding: 8 }}
        style={{ flexDirection: "row", alignItems: "center" }}
        clearButton={<Text style={{ ...typography.subtitle, color: token("foreground") }}>×</Text>}
        clearButtonClass={tw(props.clearButtonClass)} clearButtonStyle={{ width: theme.metrics.control[props.size ?? "medium"], height: theme.metrics.control[props.size ?? "medium"], justifyContent: "center", alignItems: "center" }}
        trigger={
          <View class={tw(props.triggerClass)} style={{
            flex: 1, height: theme.metrics.control[props.size ?? "medium"], paddingHorizontal: theme.metrics.paddingX[props.size ?? "medium"],
            flexDirection: "row", alignItems: "center", gap: 6,
            ...fieldSurface(props, theme.appearance === "highContrast", open()),
          }}>
            <Text class={tw(props.triggerLabelClass)} style={{ flex: 1, ...typography.body, color: token(value() ? "foreground" : "muted-foreground") }}>{title()}</Text>
            <Text class={tw(props.arrowClass)} style={{ color: token("foreground") }}>▾</Text>
          </View>
        }
      />
      {field.message()}
    </View>
  );
}
