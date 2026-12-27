import { bindControl } from "../forms/form-binding";
import { useComponentStyles } from "../design/component-styles";
import { tw, focusRing, type TailwindProps } from "../design/tailwind";
import { computed, signal, Text, token, View, type JSX } from "nsh";
import {
  OtpInput as BaseOtpInput, Progress as BaseProgress, Slider as BaseSlider,
  Toggle as BaseToggle, ToggleGroup as BaseToggleGroup, type SliderValue,
} from "nsh/base";
import { componentPalette, type ComponentColor, type ControlSize } from "../design/variants";
import { fieldFeedback, fieldSurface, stringField, type FieldAppearance, type FieldProps } from "./field-feedback";
import { useI18n } from "../design/i18n";
import { typography, useTheme } from "../design/theme";

export interface ToggleProps extends FieldProps {
  labelClass?: string;
  color?: ComponentColor;
  variant?: "solid" | "outlined" | "filled" | "text";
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

export function Toggle(source: ToggleProps) {
  const props = bindControl(useComponentStyles("Toggle", source, "labelClass", "errorClass"), false, "pressed", "onPressedChange");
  const field = fieldFeedback(props);
  const theme = useTheme();
  const draft = signal(props.defaultPressed ?? false);
  const pressed = () => props.pressed ?? draft();
  const colors = computed(() => {
    const palette = componentPalette(props.color ?? "primary", theme.appearance === "highContrast");
    const variant = props.variant ?? "solid";
    if (!pressed()) {
      const bordered = variant === "solid" || variant === "outlined";
      return { background: variant === "solid" ? token("secondary") : "transparent",
        border: bordered ? token("border") : "transparent", text: token("foreground") };
    }
    if (variant === "solid") return { background: palette.ink, border: palette.ink, text: palette.onSolid };
    return {
      background: variant === "filled" ? palette.fill : "transparent",
      border: variant === "outlined" || theme.appearance === "highContrast" ? palette.ink : "transparent",
      text: variant === "filled" ? palette.softInk : palette.ink,
    };
  });
  const control = (
    <BaseToggle ref={node => props.fieldRef?.(node)} accessibilityState={{ ...field.state(), pressed: pressed() }} accessibilityDescribedBy={field.describedBy()}
      class={tw(props, focusRing + " hover:opacity-90! active:opacity-78! disabled:opacity-50!")}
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
        borderColor: colors().border, backgroundColor: colors().background,
      }}
    >
      {props.icon}
      <Text class={tw(props.labelClass)} style={{ ...typography.body, color: colors().text,
        fontWeight: pressed() && props.variant && props.variant !== "solid" ? "600" : undefined,
        textDecorationLine: pressed() && props.variant === "text" ? "underline" : "none" }}>{props.label}</Text>
    </BaseToggle>
  );
  if (!props.fieldRef && !props.onBlur && !("errorMessage" in source || "warningMessage" in source)) return control;
  return <View onFocusOut={props.onBlur} style={{ gap: 4 }}>{control}{field.message()}</View>;
}

export interface ToggleOption<T extends string = string> extends Pick<ToggleProps,
  "label" | "icon" | "disabled" | "testID" | "class" | "classList" | "labelClass" | "color"> {
  value: T;
}

export type ToggleGroupProps<T extends string = string> = FieldProps & Pick<ToggleProps, "color" | "variant" | "size"> & {
  itemClass?: string;
  labelClass?: string;
  options: readonly ToggleOption<T>[];
  allowDeselect?: boolean;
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

export function ToggleGroup<T extends string>(source: ToggleGroupProps<T>) {
  const props = bindControl(useComponentStyles("ToggleGroup", source, "errorClass", "itemClass", "labelClass"), source.multiple ? [] : null, "value", "onValueChange");
  const field = fieldFeedback(props);
  const toList = (value?: T | readonly T[] | null): readonly T[] => typeof value === "string" ? [value] : value ?? [];
  const draft = signal(toList(props.defaultValue));
  const selected = () => props.value === undefined ? draft() : toList(props.value);
  function change(option: ToggleOption<T>, pressed: boolean) {
    if (props.disabled || option.disabled || (!pressed && props.allowDeselect === false && selected().length === 1)) return;
    const next = !pressed ? selected().filter((item) => item !== option.value)
      : props.multiple ? [...selected(), option.value] : [option.value];
    if (props.value === undefined) draft.set(next);
    if (props.multiple) props.onValueChange?.(next);
    else props.onValueChange?.(next[0] ?? null);
  }
  return (
    <View onFocusOut={props.onBlur} style={{ gap: 4 }}>
      <BaseToggleGroup ref={node => props.fieldRef?.(node)}
        class={tw(props)}
        testID={props.testID} disabled={props.disabled} axis={props.orientation ?? "horizontal"}
        accessibilityLabel={props.accessibilityLabel} accessibilityState={field.state()} accessibilityDescribedBy={field.describedBy()}
        style={{ flexDirection: props.orientation === "vertical" ? "column" : "row",
          flexWrap: props.orientation === "vertical" ? "nowrap" : "wrap", gap: 4 }}
      >
        {props.options.map((option) => (
          <Toggle class={[props.itemClass, option.class].filter(Boolean).join(" ")} classList={option.classList}
            labelClass={[props.labelClass, option.labelClass].filter(Boolean).join(" ")}
            color={option.color ?? props.color} variant={props.variant} label={option.label} icon={option.icon} size={props.size} testID={option.testID}
            disabled={props.disabled || option.disabled} pressed={selected().includes(option.value)}
            onPressedChange={(next) => change(option, next)} />
        ))}
      </BaseToggleGroup>
      {field.message()}
    </View>
  );
}

export interface OtpInputProps extends FieldProps, FieldAppearance {
  cellClass?: string;
  groupClass?: string;
  caretClass?: string;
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

export function OtpInput(source: OtpInputProps) {
  const props = bindControl(useComponentStyles("OtpInput", source, "cellClass", "groupClass", "caretClass", "errorClass"), "");
  const field = fieldFeedback(props);
  const theme = useTheme();
  const { value, change, displayed } = stringField(props);
  return (
    <View style={{ gap: 4 }}>
      <BaseOtpInput ref={node => props.fieldRef?.(node)} onBlur={props.onBlur}
        class={tw(props)}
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
          if (props.autoSubmit && props.onSubmit) {
            const submit = () => { if (!field.state().invalid && next === value()) props.onSubmit?.(next); };
            if (props.validateSubmit) props.validateSubmit(submit);
            else submit();
          }
        }}
        style={{ flexDirection: "row", gap: 12 }} groupClass={tw(props.groupClass)} groupStyle={{ flexDirection: "row", gap: 6 }}
        cellClass={tw(props.cellClass, field.state().invalid ? "disabled:opacity-50!" : "focus:border-ring! disabled:opacity-50!")}
        cellStyle={{
          ...typography.subtitle, width: theme.metrics.row[props.size ?? "medium"], height: theme.metrics.row[props.size ?? "medium"],
          alignItems: "center", justifyContent: "center", color: token("foreground"),
          ...fieldSurface(props, theme.appearance === "highContrast"),
        }}
        caretClass={tw(props.caretClass)} caretStyle={{ width: 2, height: 18, backgroundColor: token("ring") }}
      />
      {field.message()}
    </View>
  );
}

export interface SliderProps extends FieldProps {
  color?: ComponentColor;
  size?: ControlSize;
  showValue?: boolean;
  formatValue?: (value: SliderValue) => string;
  valueClass?: string;
  markClass?: string;
  trackClass?: string;
  indicatorClass?: string;
  thumbClass?: string;
  rangeClass?: string;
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

export function Slider(source: SliderProps) {
  const props = bindControl(useComponentStyles("Slider", source,
    "valueClass", "markClass", "trackClass", "indicatorClass", "thumbClass", "rangeClass", "errorClass"), source.min ?? 0);
  const field = fieldFeedback(props);
  const theme = useTheme();
  const min = () => props.min ?? 0;
  const draft = signal<SliderValue>(props.defaultValue ?? min());
  const value = () => props.value === undefined ? draft() : props.value ?? min();
  const vertical = () => props.orientation === "vertical";
  const size = () => props.size ?? "medium";
  const thickness = () => ({ small: 4, medium: 6, large: 8 })[size()];
  const thumb = () => ({ small: 12, medium: 16, large: 20 })[size()];
  const ink = () => field.state().invalid ? token("destructive")
    : componentPalette(props.color ?? "primary", theme.appearance === "highContrast").ink;
  const readout = () => {
    const current = value();
    return props.formatValue?.(current) ?? (typeof current === "number" ? String(current) : current.join(" – "));
  };
  const position = (mark: number) => {
    const extent = (props.max ?? 100) - min();
    return extent > 0 ? (mark - min()) / extent * 100 : 0;
  };
  return (
    <View onFocusOut={props.onBlur} style={{ gap: 4 }}>
      {props.showValue ? <Text class={tw(props.valueClass)} style={{ ...typography.body, color: ink() }}>{readout()}</Text> : null}
      <View style={{ flexDirection: vertical() ? "row" : "column", gap: 4 }}>
        <BaseSlider ref={node => props.fieldRef?.(node)}
          class={tw(props, "disabled:opacity-50!")}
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
          trackClass={tw(props.trackClass)} trackStyle={vertical()
            ? { width: theme.metrics.control[size()], height: 160, alignItems: "center" }
            : { height: theme.metrics.control[size()], justifyContent: "center" }}
          indicatorClass={tw(props.indicatorClass)} indicatorStyle={{ ...(vertical() ? { width: thickness(), flex: 1 } : { height: thickness() }),
            borderRadius: thickness() / 2, backgroundColor: token("secondary") }}
          rangeClass={tw(props.rangeClass)} rangeStyle={{ borderRadius: thickness() / 2, backgroundColor: ink() }}
          thumbClass={tw(props.thumbClass, "focus-visible:border-ring! focus-visible:bg-accent!")}
          thumbStyle={{
            width: thumb(), height: thumb(), borderRadius: thumb() / 2, borderWidth: 2,
            borderColor: ink(), backgroundColor: token("card"),
          }}
        />
        {props.marks?.length ? (
          <View accessibilityElementsHidden style={vertical() ? { width: 5, height: 160 } : { height: 5 }}>
            {props.marks.filter((n) => n >= min() && n <= (props.max ?? 100)).map((n) => (
              <View class={tw(props.markClass)} style={{
                position: "absolute", backgroundColor: token("muted-foreground"),
                ...(vertical() ? { width: 5, height: 1, bottom: `${position(n)}%` as const }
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

export interface ProgressProps extends TailwindProps {
  color?: ComponentColor;
  size?: ControlSize;
  variant?: "line" | "steps";
  steps?: number;
  showPercent?: boolean;
  formatPercent?: (percent: number) => string;
  trackClass?: string;
  indicatorClass?: string;
  labelClass?: string;
  value?: number;
  max?: number;
  indeterminate?: boolean;
  label?: string;
  status?: "idle" | "running" | "completed" | "failed";
  testID?: string;
}

export function Progress(source: ProgressProps) {
  const props = useComponentStyles("Progress", source, "trackClass", "indicatorClass", "labelClass");
  const i18n = useI18n();
  const theme = useTheme();
  const percent = () => {
    const max = props.max ?? 100;
    const value = props.value ?? 0;
    return max > 0 && Number.isFinite(value) ? Math.max(0, Math.min(100, value / max * 100)) : 0;
  };
  const height = () => theme.metrics.control[props.size ?? "medium"] / 4;
  const ink = () => props.status === "failed" ? token("destructive")
    : componentPalette(props.color ?? "primary", theme.appearance === "highContrast").ink;
  const steps = () => props.variant === "steps" && !props.indeterminate
    ? Math.min(100, Math.max(1, Math.floor(props.steps || 5))) : 0;
  const label = () => {
    if (props.showPercent === false) return props.label;
    if (!props.label && !props.showPercent) return undefined;
    const formatted = props.indeterminate ? i18n.t("common.loading")
      : props.formatPercent?.(percent()) ?? i18n.formatPercent(percent() / 100);
    return props.label ? props.label + " · " + formatted : formatted;
  };
  return (
    <View style={{ gap: 4 }}>
      <BaseProgress
        class={tw(props)}
        value={props.indeterminate ? undefined : percent()} indeterminate={props.indeterminate}
        accessibilityLabel={props.label} accessibilityState={{ busy: props.indeterminate || props.status === "running" }}
        testID={props.testID}
        trackClass={steps() ? "hidden!" : tw(props.trackClass)} trackStyle={{ height: height(), borderRadius: height() / 2, backgroundColor: token("secondary") }}
        indicatorClass={steps() ? undefined : tw(props.indicatorClass)} indicatorStyle={{
          height: height(), borderRadius: height() / 2, width: props.indeterminate ? "33%" : undefined,
          backgroundColor: ink(),
        }}
      >
        {steps() ? (
          <View accessibilityElementsHidden style={{ flexDirection: "row", gap: 2 }}>
            {Array.from({ length: steps() }, (_, index) => (
              <View class={tw(props.trackClass)} style={{ flex: 1, height: height(), borderRadius: 2, overflow: "hidden", backgroundColor: token("secondary") }}>
                <View class={tw(props.indicatorClass)} style={{ height: "100%", backgroundColor: ink(),
                  width: `${Math.min(100, Math.max(0, percent() * steps() - index * 100))}%` as const }} />
              </View>
            ))}
          </View>
        ) : null}
      </BaseProgress>
      {label() ? (
        <Text class={tw(props.labelClass)} style={{ ...typography.caption, color: token("muted-foreground") }}>
          {label()}
        </Text>
      ) : null}
    </View>
  );
}
