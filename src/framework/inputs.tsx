import { signal, Text, token, View, type JSX } from "nsh";
import {
  OtpInput as BaseOtpInput, Progress as BaseProgress, Slider as BaseSlider,
  Toggle as BaseToggle, ToggleGroup as BaseToggleGroup, type SliderValue,
} from "nsh/base";
import type { ControlSize } from "./controls";
import { fieldFeedback, stringField, type FieldProps } from "./field-feedback";
import { useI18n } from "./i18n";
import { typography, useTheme } from "./theme";

export interface ToggleProps {
  pressed?: boolean;
  defaultPressed?: boolean;
  onPressedChange?: (pressed: boolean) => void;
  disabled?: boolean;
  label: string;
  icon?: JSX.Element;
  size?: ControlSize;
  accessibilityLabel?: string;
  testID?: string;
}

export function Toggle(props: ToggleProps) {
  const theme = useTheme();
  const draft = signal(props.defaultPressed ?? false);
  const pressed = () => props.pressed ?? draft();
  return (
    <BaseToggle
      testID={props.testID} accessibilityLabel={props.accessibilityLabel ?? props.label}
      pressed={pressed()} disabled={props.disabled}
      onChange={({ pressed: next }) => {
        if (props.disabled) return;
        if (props.pressed === undefined) draft.set(next);
        props.onPressedChange?.(next);
      }}
      style={{
        flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6,
        height: theme.metrics.control[props.size ?? "medium"],
        paddingHorizontal: theme.metrics.paddingX[props.size ?? "medium"],
        borderRadius: token("radius"), borderWidth: 1,
        borderColor: token(pressed() ? "primary" : "border"),
        backgroundColor: token(pressed() ? "primary" : "secondary"),
      }}
      hoverStyle={{ opacity: 0.9 }} activeStyle={{ opacity: 0.78 }} disabledStyle={{ opacity: 0.5 }}
      focusVisibleStyle={{ outlineStyle: "solid", outlineWidth: 2, outlineColor: token("ring") }}
    >
      {props.icon}
      <Text style={{ ...typography.body, color: token(pressed() ? "primary-foreground" : "foreground") }}>{props.label}</Text>
    </BaseToggle>
  );
}

export interface ToggleOption<T extends string = string> extends Pick<ToggleProps, "label" | "icon" | "disabled" | "testID"> {
  value: T;
}

export type ToggleGroupProps<T extends string = string> = FieldProps & {
  options: readonly ToggleOption<T>[];
  size?: ControlSize;
  orientation?: "horizontal" | "vertical";
} & ({
  multiple?: false;
  value?: T | null;
  defaultValue?: T | null;
  onValueChange?: (value: T | null) => void;
} | {
  multiple: true;
  value?: readonly T[] | null;
  defaultValue?: readonly T[] | null;
  onValueChange?: (value: T[]) => void;
});

export function ToggleGroup<T extends string>(props: ToggleGroupProps<T>) {
  const field = fieldFeedback(props);
  const toList = (value?: T | readonly T[] | null): readonly T[] => typeof value === "string" ? [value] : value ?? [];
  const draft = signal(toList(props.defaultValue));
  const selected = () => props.value === undefined ? draft() : toList(props.value);
  function change(option: ToggleOption<T>, pressed: boolean) {
    if (props.disabled || option.disabled) return;
    const next = !pressed ? selected().filter((item) => item !== option.value)
      : props.multiple ? [...selected(), option.value] : [option.value];
    if (props.value === undefined) draft.set(next);
    if (props.multiple) props.onValueChange?.(next);
    else props.onValueChange?.(next[0] ?? null);
  }
  return (
    <View style={{ gap: 4 }}>
      <BaseToggleGroup
        testID={props.testID} disabled={props.disabled} axis={props.orientation ?? "horizontal"}
        accessibilityLabel={props.accessibilityLabel} accessibilityState={field.state()} accessibilityDescribedBy={field.describedBy()}
        style={{ flexDirection: props.orientation === "vertical" ? "column" : "row",
          flexWrap: props.orientation === "vertical" ? "nowrap" : "wrap", gap: 4 }}
      >
        {props.options.map((option) => (
          <Toggle label={option.label} icon={option.icon} size={props.size} testID={option.testID}
            disabled={props.disabled || option.disabled} pressed={selected().includes(option.value)}
            onPressedChange={(next) => change(option, next)} />
        ))}
      </BaseToggleGroup>
      {field.message()}
    </View>
  );
}

export interface OtpInputProps extends FieldProps {
  value?: string | null;
  defaultValue?: string;
  onChange?: (value: string) => void;
  onComplete?: (value: string) => void;
  autoSubmit?: boolean;
  onSubmit?: (value: string) => void;
  length: number;
  groups?: number;
  validationType?: "numeric" | "alphanumeric";
  masked?: boolean;
}

export function OtpInput(props: OtpInputProps) {
  const field = fieldFeedback(props);
  const theme = useTheme();
  const { value, change, displayed } = stringField(props);
  return (
    <View style={{ gap: 4 }}>
      <BaseOtpInput
        length={props.length} value={displayed()} groups={props.groups}
        validationType={props.validationType} masked={props.masked} disabled={props.disabled}
        testID={props.testID} accessibilityLabel={props.accessibilityLabel}
        accessibilityState={field.state()} accessibilityDescribedBy={field.describedBy()}
        onChange={({ value: next }) => {
          if (props.disabled) return;
          change(next);
        }}
        onComplete={({ value: next }) => {
          if (props.disabled || next !== value()) return;
          props.onComplete?.(next);
          if (props.autoSubmit && !field.state().invalid) props.onSubmit?.(next);
        }}
        style={{ flexDirection: "row", gap: 12 }} groupStyle={{ flexDirection: "row", gap: 6 }}
        cellClass="focus:border-ring disabled:opacity-50"
        cellStyle={{
          ...typography.subtitle, width: theme.metrics.row.medium, height: theme.metrics.row.medium,
          alignItems: "center", justifyContent: "center", borderRadius: token("radius"), borderWidth: 1,
          borderColor: field.border(), backgroundColor: token("card"), color: token("foreground"),
        }}
        caretStyle={{ width: 2, height: 18, backgroundColor: token("ring") }}
      />
      {field.message()}
    </View>
  );
}

export interface SliderProps extends FieldProps {
  value?: SliderValue | null;
  defaultValue?: SliderValue;
  onChange?: (value: SliderValue) => void;
  onChangeEnd?: (value: SliderValue) => void;
  min?: number;
  max?: number;
  step?: number;
  orientation?: "horizontal" | "vertical";
  marks?: readonly number[];
  startAccessibilityLabel?: string;
}

export function Slider(props: SliderProps) {
  const field = fieldFeedback(props);
  const theme = useTheme();
  const min = () => props.min ?? 0;
  const draft = signal<SliderValue>(props.defaultValue ?? min());
  const value = () => props.value === undefined ? draft() : props.value ?? min();
  const vertical = props.orientation === "vertical";
  const position = (mark: number) => {
    const extent = (props.max ?? 100) - min();
    return extent > 0 ? (mark - min()) / extent * 100 : 0;
  };
  return (
    <View style={{ gap: 4 }}>
      <View style={{ flexDirection: vertical ? "row" : "column", gap: 4 }}>
        <BaseSlider
          value={value()} min={props.min} max={props.max} step={props.step}
          axis={props.orientation ?? "horizontal"} disabled={props.disabled}
          testID={props.testID} accessibilityLabel={props.accessibilityLabel}
          startAccessibilityLabel={props.startAccessibilityLabel}
          accessibilityState={field.state()} accessibilityDescribedBy={field.describedBy()}
          onChange={({ value: next }) => {
            if (props.disabled) return;
            if (props.value === undefined) draft.set(next);
            props.onChange?.(next);
          }}
          onChangeEnd={() => { if (!props.disabled) props.onChangeEnd?.(value()); }}
          disabledStyle={{ opacity: 0.5 }}
          trackStyle={vertical
            ? { width: theme.metrics.control.medium, height: 160, alignItems: "center" }
            : { height: theme.metrics.control.medium, justifyContent: "center" }}
          indicatorStyle={{ ...(vertical ? { width: 6, flex: 1 } : { height: 6 }), borderRadius: 3, backgroundColor: token("secondary") }}
          rangeStyle={{ borderRadius: 3, backgroundColor: token(field.state().invalid ? "destructive" : "primary") }}
          thumbClass="focus-visible:border-ring focus-visible:bg-accent"
          thumbStyle={{
            width: 16, height: 16, borderRadius: 8, borderWidth: 2,
            borderColor: token(field.state().invalid ? "destructive" : "primary"), backgroundColor: token("card"),
          }}
        />
        {props.marks?.length ? (
          <View accessibilityElementsHidden style={vertical ? { width: 5, height: 160 } : { height: 5 }}>
            {props.marks.filter((n) => n >= min() && n <= (props.max ?? 100)).map((n) => (
              <View style={{
                position: "absolute", backgroundColor: token("muted-foreground"),
                ...(vertical ? { width: 5, height: 1, bottom: `${position(n)}%` as const }
                  : { width: 1, height: 5, start: `${position(n)}%` as const }),
              }} />
            ))}
          </View>
        ) : null}
      </View>
      {field.message()}
    </View>
  );
}

export interface ProgressProps {
  value?: number;
  max?: number;
  indeterminate?: boolean;
  label?: string;
  status?: "idle" | "running" | "completed" | "failed";
  testID?: string;
}

export function Progress(props: ProgressProps) {
  const i18n = useI18n();
  const theme = useTheme();
  const percent = () => {
    const max = props.max ?? 100;
    const value = props.value ?? 0;
    return max > 0 && Number.isFinite(value) ? Math.max(0, Math.min(100, value / max * 100)) : 0;
  };
  const height = () => theme.metrics.control.medium / 4;
  return (
    <View style={{ gap: 4 }}>
      <BaseProgress
        value={props.indeterminate ? undefined : percent()} indeterminate={props.indeterminate}
        accessibilityLabel={props.label} accessibilityState={{ busy: props.indeterminate || props.status === "running" }}
        testID={props.testID}
        trackStyle={{ height: height(), borderRadius: height() / 2, backgroundColor: token("secondary") }}
        indicatorStyle={{
          height: height(), borderRadius: height() / 2, width: props.indeterminate ? "33%" : undefined,
          backgroundColor: token(props.status === "failed" ? "destructive" : "primary"),
        }}
      />
      {props.label ? (
        <Text style={{ ...typography.caption, color: token("muted-foreground") }}>
          {`${props.label} · ${props.indeterminate ? i18n.t("common.loading") : i18n.formatPercent(percent() / 100)}`}
        </Text>
      ) : null}
    </View>
  );
}
