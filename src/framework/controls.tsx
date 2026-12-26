import type { JSX, InputStyle, ViewRef, ViewStyle } from "nsh";
import { useTheme, typography } from "./theme";
import { useI18n } from "./i18n";
import { signal, Text, token, View } from "nsh";
import {
  Button as BaseButton,
  Checkbox as BaseCheckbox,
  Combobox as BaseCombobox,
  Input as BaseInput,
  NumberInput as BaseNumberInput,
  OtpInput as BaseOtpInput,
  Progress as BaseProgress,
  Radio as BaseRadio,
  RadioGroup as BaseRadioGroup,
  Select as BaseSelect,
  Slider as BaseSlider,
  Switch as BaseSwitch,
} from "nsh/base";

export type ControlSize = "small" | "medium" | "large";

export interface ButtonProps {
  label: string;
  appearance?: "primary" | "secondary" | "subtle" | "danger";
  size?: ControlSize;
  disabled?: boolean;
  loading?: boolean;
  selected?: boolean;
  expanded?: boolean;
  hasPopup?: boolean;
  iconStart?: JSX.Element;
  iconEnd?: JSX.Element;
  onPress?: () => void;
  testID?: string;
  accessibilityLabel?: string;
  accessibilityHint?: string;
  tooltip?: JSX.Element;
}

export function Button(props: ButtonProps) {
  const theme = useTheme();
  const i18n = useI18n();
  const disabled = () => props.disabled || props.loading;
  const fill = () => {
    if (disabled()) return token("muted");
    if (props.appearance === "danger") return token("destructive");
    if (props.appearance === "secondary") return token("secondary");
    if (props.appearance === "subtle") return "transparent";
    return token("primary");
  };
  const labelColor = () => {
    if (disabled()) return token("muted-foreground");
    if (props.appearance === "danger") return token("destructive-foreground");
    if (props.appearance === "secondary" || props.appearance === "subtle") return token("foreground");
    return token("primary-foreground");
  };
  const style = (): ViewStyle => ({
    height: theme.metrics.control[props.size ?? "medium"],
    paddingHorizontal: theme.metrics.paddingX[props.size ?? "medium"],
    borderRadius: token("radius"),
    borderCurve: "continuous",
    borderWidth: 1,
    borderColor: disabled() || props.appearance === "secondary" ? token("border") : fill(),
    backgroundColor: fill(),
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  });
  return (
    <BaseButton
      disabled={disabled()}
      busy={props.loading}
      selected={props.selected}
      expanded={props.expanded}
      hasPopup={props.hasPopup}
      onPress={() => {
        if (!disabled()) props.onPress?.();
      }}
      testID={props.testID}
      accessibilityLabel={props.accessibilityLabel ?? props.label}
      accessibilityHint={props.loading ? i18n.t("common.loading") : props.accessibilityHint}
      tooltip={props.tooltip}
      style={style()}
      hoverStyle={disabled() ? undefined : props.appearance === "subtle" ? { backgroundColor: token("accent") } : { opacity: 0.92 }}
      activeStyle={disabled() ? undefined : theme.motion === "reduced" ? { opacity: 0.84 } : { opacity: 0.84, transform: [{ scale: 0.98 }] }}
      focusVisibleStyle={{ borderColor: token("ring"), outlineStyle: "solid", outlineWidth: 2, outlineColor: token("ring") }}
    >
      {props.iconStart}
      <Text style={{ ...typography.body, fontWeight: "500", color: labelColor(), numberOfLines: 1 }}>
        {props.loading ? i18n.t("common.loading") : props.label}
      </Text>
      {props.iconEnd}
    </BaseButton>
  );
}

export interface CheckboxProps {
  checked?: boolean;
  defaultChecked?: boolean;
  indeterminate?: boolean;
  disabled?: boolean;
  invalid?: boolean;
  errorMessage?: string;
  label?: string;
  children?: JSX.Element;
  onChange?: (checked: boolean) => void;
  testID?: string;
}

export function Checkbox(props: CheckboxProps) {
  const errorRef = signal<ViewRef | null>(null);
  const draft = signal(props.defaultChecked ?? false);
  const checked = () => props.checked ?? draft();
  const mark = () => props.indeterminate ? "−" : checked() ? "✓" : "";
  return (
    <View style={{ gap: 4 }}>
      <BaseCheckbox
        checked={checked()}
        indeterminate={props.indeterminate}
        disabled={props.disabled}
        invalid={props.invalid}
        onChange={({ checked: next }) => {
          if (props.disabled) return;
          if (props.checked === undefined) draft.set(next);
          props.onChange?.(next);
        }}
        testID={props.testID}
        accessibilityLabel={props.label}
        accessibilityDescribedBy={props.errorMessage ? errorRef() : null}
        accessibilityState={{ disabled: props.disabled, invalid: props.invalid }}
        class="flex-row items-center gap-2"
        focusVisibleStyle={{ outlineStyle: "solid", outlineWidth: 2, outlineColor: token("ring") }}
        indicatorClass="items-center justify-center rounded-[4px] border"
        indicatorStyle={{
          width: 16,
          height: 16,
          borderColor: props.indeterminate || checked() ? token("primary") : token("input"),
          backgroundColor: props.indeterminate || checked() ? token("primary") : token("card"),
        }}
        indicator={<Text style={{ fontSize: 12, lineHeight: 16, fontWeight: "700", color: token("primary-foreground") }}>{mark()}</Text>}
        children={props.children ?? (props.label ? <Text style={{ ...typography.body, color: token("foreground") }}>{props.label}</Text> : undefined)}
      />
      {props.errorMessage ? (
        <Text ref={errorRef.set} style={{ ...typography.caption, color: token("destructive") }}>{props.errorMessage}</Text>
      ) : null}
    </View>
  );
}

export interface SwitchProps {
  checked?: boolean;
  defaultChecked?: boolean;
  disabled?: boolean;
  label?: string;
  description?: string;
  onChange?: (checked: boolean) => void;
  testID?: string;
}

export function Switch(props: SwitchProps) {
  const draft = signal(props.defaultChecked ?? false);
  const checked = () => props.checked ?? draft();
  return (
    <BaseSwitch
      checked={checked()}
      disabled={props.disabled}
      onChange={({ checked: next }) => {
        if (props.disabled) return;
        if (props.checked === undefined) draft.set(next);
        props.onChange?.(next);
      }}
      testID={props.testID}
      accessibilityLabel={props.label}
      accessibilityHint={props.description}
      style={{ flexDirection: "row", alignItems: "center", gap: 8 }}
      focusVisibleStyle={{ outlineStyle: "solid", outlineWidth: 2, outlineColor: token("ring") }}
      trackStyle={{
        width: 42,
        height: 24,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: checked() ? token("primary") : token("border"),
        backgroundColor: checked() ? token("primary") : token("secondary"),
      }}
      thumbStyle={{
        position: "absolute",
        left: 3,
        top: 3,
        width: 16,
        height: 16,
        borderRadius: 8,
        backgroundColor: checked() ? token("primary-foreground") : token("foreground"),
        transform: [{ translateX: checked() ? 18 : 0 }],
      }}
      checkedStyle={{ opacity: 1 }}
      disabledStyle={{ opacity: 0.5 }}
    >
      {props.label ? <Text style={{ ...typography.body, color: token("foreground") }}>{props.label}</Text> : undefined}
    </BaseSwitch>
  );
}

export interface RadioOption<T extends string> {
  value: T;
  label: string;
  disabled?: boolean;
}

export interface RadioProps<T extends string = string> {
  name: string;
  value: T;
  checked: boolean;
  label?: string;
  disabled?: boolean;
  onChange: (value: T) => void;
  testID?: string;
}

export function Radio<T extends string>(props: RadioProps<T>) {
  return (
    <BaseRadio
      checked={props.checked}
      disabled={props.disabled}
      onChange={({ checked }) => {
        if (checked && !props.disabled) props.onChange(props.value);
      }}
      testID={props.testID}
      accessibilityLabel={props.label ?? props.value}
      class="flex-row items-center gap-2"
      focusVisibleStyle={{ outlineStyle: "solid", outlineWidth: 2, outlineColor: token("ring") }}
      disabledStyle={{ opacity: 0.5 }}
    >
      <View
        style={{
          width: 16,
          height: 16,
          borderRadius: 8,
          borderWidth: 1,
          borderColor: props.checked ? token("primary") : token("input"),
          backgroundColor: props.checked ? token("primary") : token("card"),
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        {props.checked ? <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: token("primary-foreground") }} /> : null}
      </View>
      {props.label ? <Text style={{ ...typography.body, color: token("foreground") }}>{props.label}</Text> : null}
    </BaseRadio>
  );
}

export interface RadioGroupProps<T extends string = string> {
  value?: T | null;
  defaultValue?: T | null;
  options: readonly RadioOption<T>[];
  orientation?: "horizontal" | "vertical";
  disabled?: boolean;
  invalid?: boolean;
  errorMessage?: string;
  accessibilityLabel?: string;
  accessibilityDescribedBy?: ViewRef | null;
  onChange?: (value: T) => void;
  testID?: string;
}

export function RadioGroup<T extends string>(props: RadioGroupProps<T>) {
  const errorRef = signal<ViewRef | null>(null);
  const draft = signal<T | null>(props.defaultValue ?? null);
  const value = () => props.value === undefined ? draft() : props.value;
  const orientation = props.orientation ?? "vertical";

  return (
    <View style={{ gap: 4 }}>
      <BaseRadioGroup
        axis={orientation}
        accessibilityLabel={props.accessibilityLabel}
        accessibilityDescribedBy={props.errorMessage ? errorRef() : props.accessibilityDescribedBy}
        testID={props.testID}
        style={{ flexDirection: orientation === "horizontal" ? "row" : "column", gap: 8 }}
        accessibilityState={{ disabled: props.disabled, invalid: props.invalid }}
      >
        {props.options.map((option) => (
          <Radio
            name="radio-group"
            value={option.value}
            label={option.label}
            checked={value() === option.value}
            disabled={props.disabled || option.disabled}
            onChange={(next) => {
              if (props.value === undefined) draft.set(next);
              props.onChange?.(next);
            }}
          />
        ))}
      </BaseRadioGroup>
      {props.errorMessage ? <Text ref={errorRef.set} style={{ ...typography.caption, color: token("destructive") }}>{props.errorMessage}</Text> : null}
    </View>
  );
}

export interface TextFieldProps {
  size?: ControlSize;
  value?: string;
  defaultValue?: string;
  onChange?: (value: string) => void;
  placeholder?: string;
  label?: string;
  description?: string;
  errorMessage?: string;
  disabled?: boolean;
  readOnly?: boolean;
  invalid?: boolean;
  type?: "text" | "password" | "search" | "email" | "url";
  multiline?: boolean;
  maxLength?: number;
  onSubmit?: (value: string) => void;
  testID?: string;
}

export function TextField(props: TextFieldProps) {
  const draft = signal(props.defaultValue ?? "");
  const value = () => props.value ?? draft();
  const keyboardType = props.type === "email" ? "email-address" : props.type === "url" ? "url" : props.type === "search" ? "default" : "default";
  const theme = useTheme();
  const errorRef = signal<ViewRef | null>(null);
  const style = (): InputStyle => ({
    height: props.multiline ? theme.metrics.row.medium * 2 : theme.metrics.control[props.size ?? "medium"],
    paddingHorizontal: theme.metrics.paddingX[props.size ?? "medium"],
    paddingVertical: props.multiline ? 8 : 0,
    borderRadius: token("radius") as number,
    borderCurve: "continuous",
    borderWidth: 1,
    borderColor: props.invalid ? token("destructive") : token("input"),
    backgroundColor: props.disabled ? token("muted") : token("card"),
    color: token("foreground"),
    placeholderColor: token("muted-foreground"),
    caretColor: token("ring"),
    ...typography.body,
  });
  return (
    <View style={{ gap: 4 }}>
      {props.label ? <Text style={{ ...typography.body, fontWeight: "500", color: token("foreground") }}>{props.label}</Text> : null}
      <BaseInput
        value={value()}
        defaultValue={props.value === undefined ? props.defaultValue : undefined}
        placeholder={props.placeholder}
        masked={props.type === "password"}
        keyboardType={keyboardType}
        multiline={props.multiline}
        maxLength={props.maxLength}
        readonly={props.readOnly}
        disabled={props.disabled}
        testID={props.testID}
        accessibilityLabel={props.label}
        accessibilityHint={props.description}
        accessibilityDescribedBy={props.errorMessage ? errorRef() : null}
        accessibilityState={{ disabled: props.disabled, invalid: props.invalid }}
        onChange={({ value: next }) => {
          if (props.value === undefined) draft.set(next);
          props.onChange?.(next);
        }}
        onSubmit={({ text }) => props.onSubmit?.(text)}
        style={style()}
        focusVisibleStyle={{ borderColor: token("ring"), outlineStyle: "solid", outlineWidth: 2, outlineColor: token("ring") }}
        disabledStyle={{ opacity: 0.5 }}
      />
      {props.description ? <Text style={{ ...typography.caption, color: token("muted-foreground") }}>{props.description}</Text> : null}
      {props.errorMessage ? <Text ref={errorRef.set} style={{ ...typography.caption, color: token("destructive") }}>{props.errorMessage}</Text> : null}
    </View>
  );
}

export interface SelectOption<T extends string = string> {
  value: T;
  title: string;
  disabled?: boolean;
  group?: string;
}

export interface SelectProps<T extends string = string> {
  size?: ControlSize;
  value?: T | null;
  defaultValue?: T | null;
  onChange?: (value: T | null) => void;
  items: readonly SelectOption<T>[];
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean, reason: string) => void;
  query?: string;
  onQueryChange?: (query: string) => void;
  searchable?: boolean;
  disabled?: boolean;
  cleanable?: boolean;
  placeholder?: string;
  invalid?: boolean;
  errorMessage?: string;
  accessibilityLabel?: string;
  accessibilityDescribedBy?: ViewRef | null;
  testID?: string;
}

export function Select<T extends string>(props: SelectProps<T>) {
  const draftValue = signal<T | null>(props.defaultValue ?? null);
  const draftOpen = signal(props.defaultOpen ?? false);
  const draftQuery = signal("");
  const value = () => props.value === undefined ? draftValue() : props.value;
  const open = () => !props.disabled && (props.open ?? draftOpen());
  const query = () => props.query ?? draftQuery();
  const title = () => props.items.find((item) => item.value === value())?.title ?? props.placeholder ?? "Choose";
  const theme = useTheme();
  const errorRef = signal<ViewRef | null>(null);

  return (
    <View style={{ gap: 4 }}>
      <BaseSelect
        items={[...props.items]}
        value={value()}
        open={open()}
        query={query()}
        searchable={props.searchable}
        disabled={props.disabled}
        cleanable={props.cleanable}
        placeholder={props.placeholder}
        testID={props.testID}
        accessibilityLabel={props.accessibilityLabel}
        accessibilityDescribedBy={props.errorMessage ? errorRef() : props.accessibilityDescribedBy}
        focusVisibleStyle={{ outlineStyle: "solid", outlineWidth: 2, outlineColor: token("ring") }}
        accessibilityState={{ disabled: props.disabled, invalid: props.invalid }}
        onChange={({ value: next }) => {
          if (props.disabled) return;
          if (props.value === undefined) draftValue.set(next as T | null);
          props.onChange?.(next as T | null);
        }}
        onOpenChange={({ open: next, reason }) => {
          if (props.disabled && next) return;
          if (props.open === undefined) draftOpen.set(next);
          props.onOpenChange?.(next, reason);
        }}
        onQueryChange={({ query: next }) => {
          if (props.disabled) return;
          if (props.query === undefined) draftQuery.set(next);
          props.onQueryChange?.(next);
        }}
        trigger={
          <View
            style={{
              height: theme.metrics.control[props.size ?? "medium"],
              minWidth: 180,
              paddingHorizontal: theme.metrics.paddingX[props.size ?? "medium"],
              borderRadius: token("radius") as number,
              borderWidth: 1,
              borderColor: props.invalid ? token("destructive") : open() ? token("ring") : token("input"),
              backgroundColor: props.disabled ? token("muted") : token("card"),
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 8,
            }}
          >
            <Text style={{ flex: 1, ...typography.body, color: value() === null ? token("muted-foreground") : token("foreground") }}>{title()}</Text>
            <Text style={{ ...typography.caption, color: token("muted-foreground") }}>▾</Text>
          </View>
        }
        popupStyle={{ backgroundColor: token("popover"), borderColor: token("border") }}
        itemStyle={{ ...typography.body, height: theme.metrics.row.medium, paddingHorizontal: theme.metrics.paddingX.medium, color: token("foreground") }}
        itemClass="focus:bg-accent selected:bg-accent"
      />
      {props.errorMessage ? <Text ref={errorRef.set} style={{ ...typography.caption, color: token("destructive") }}>{props.errorMessage}</Text> : null}
    </View>
  );
}

export interface ComboboxProps<T extends string = string> {
  value?: T | null;
  defaultValue?: T | null;
  onChange?: (value: T | null) => void;
  items: readonly SelectOption<T>[];
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean, reason: string) => void;
  query?: string;
  onQueryChange?: (query: string) => void;
  disabled?: boolean;
  cleanable?: boolean;
  placeholder?: string;
  invalid?: boolean;
  errorMessage?: string;
  accessibilityLabel?: string;
  accessibilityDescribedBy?: ViewRef | null;
  testID?: string;
}

export function Combobox<T extends string>(props: ComboboxProps<T>) {
  const errorRef = signal<ViewRef | null>(null);
  const draftValue = signal<T | null>(props.defaultValue ?? null);
  const draftOpen = signal(props.defaultOpen ?? false);
  const draftQuery = signal("");
  const value = () => props.value === undefined ? draftValue() : props.value;
  const open = () => !props.disabled && (props.open ?? draftOpen());
  const query = () => props.query ?? draftQuery();


  return (
    <View style={{ gap: 4 }}>
      <BaseCombobox
        items={[...props.items]}
        multiple={false}
        value={value() === null ? [] : [value()!]}
        open={open()}
        query={query()}
        disabled={props.disabled}
        cleanable={props.cleanable}
        placeholder={props.placeholder}
        testID={props.testID}
        accessibilityLabel={props.accessibilityLabel}
        accessibilityDescribedBy={props.errorMessage ? errorRef() : props.accessibilityDescribedBy}
        accessibilityState={{ disabled: props.disabled, invalid: props.invalid }}
        onChange={({ value: next }) => {
          if (props.disabled) return;
          const nextValue = (next[0] as T | undefined) ?? null;
          if (props.value === undefined) draftValue.set(nextValue);
          props.onChange?.(nextValue);
        }}
        onOpenChange={({ open: next, reason }) => {
          if (props.disabled && next) return;
          if (props.open === undefined) draftOpen.set(next);
          props.onOpenChange?.(next, reason);
        }}
        onQueryChange={({ query: next }) => {
          if (props.disabled) return;
          if (props.query === undefined) draftQuery.set(next);
          props.onQueryChange?.(next);
        }}
        inputStyle={{
          height: 32,
          paddingHorizontal: 10,
          borderRadius: token("radius") as number,
          borderWidth: 1,
          borderColor: props.invalid ? token("destructive") : token("input"),
          backgroundColor: props.disabled ? token("muted") : token("card"),
          color: token("foreground"),
          placeholderColor: token("muted-foreground"),
          fontSize: 13,
        }}
        popupStyle={{ backgroundColor: token("popover"), borderColor: token("border") }}
        itemStyle={{ ...typography.body, color: token("foreground") }}
      />
      {props.errorMessage ? <Text ref={errorRef.set} style={{ ...typography.caption, color: token("destructive") }}>{props.errorMessage}</Text> : null}
    </View>
  );
}

export interface NumberInputProps {
  value?: number | null;
  defaultValue?: number | null;
  onChange?: (value: number | null) => void;
  onChangeEnd?: (value: number | null) => void;
  min?: number | null;
  max?: number | null;
  step?: number;
  disabled?: boolean;
  readOnly?: boolean;
  invalid?: boolean;
  errorMessage?: string;
  placeholder?: string;
  accessibilityLabel?: string;
  accessibilityDescribedBy?: ViewRef | null;
  testID?: string;
}

export function NumberInput(props: NumberInputProps) {
  const errorRef = signal<ViewRef | null>(null);
  const draft = signal<number | null>(props.defaultValue ?? null);
  const value = () => props.value === undefined ? draft() : props.value;

  let editing = false;
  const commit = () => {
    if (!editing || props.disabled || props.readOnly) return;
    editing = false;
    props.onChangeEnd?.(value());
  };

  return (
    <View style={{ gap: 4 }}>
      <BaseNumberInput
        value={value()}
        min={props.min}
        max={props.max}
        step={props.step}
        disabled={props.disabled}
        readonly={props.readOnly}
        placeholder={props.placeholder}
        accessibilityLabel={props.accessibilityLabel}
        accessibilityDescribedBy={props.errorMessage ? errorRef() : props.accessibilityDescribedBy}
        accessibilityState={{ disabled: props.disabled, invalid: props.invalid }}
        testID={props.testID}
        onChange={({ value: next }) => {
          if (props.disabled || props.readOnly) return;
          editing = true;
          if (props.value === undefined) draft.set(next);
          props.onChange?.(next);
        }}
        onSubmit={commit}
        onBlur={commit}
        inputStyle={{
          height: 32,
          paddingHorizontal: 10,
          borderRadius: token("radius") as number,
          borderWidth: 1,
          borderColor: props.invalid ? token("destructive") : token("input"),
          backgroundColor: props.disabled ? token("muted") : token("card"),
          color: token("foreground"),
          placeholderColor: token("muted-foreground"),
          fontSize: 13,
        }}
      />
      {props.errorMessage ? <Text ref={errorRef.set} style={{ ...typography.caption, color: token("destructive") }}>{props.errorMessage}</Text> : null}
    </View>
  );
}

export interface OtpInputProps {
  value?: string;
  defaultValue?: string;
  onChange?: (value: string) => void;
  onComplete?: (value: string) => void;
  length: number;
  validationType?: "numeric" | "alphanumeric";
  masked?: boolean;
  disabled?: boolean;
  invalid?: boolean;
  errorMessage?: string;
  accessibilityLabel?: string;
  testID?: string;
}

export function OtpInput(props: OtpInputProps) {
  const draft = signal(props.defaultValue ?? "");
  const value = () => props.value ?? draft();

  return (
    <View style={{ gap: 4 }}>
      <BaseOtpInput
        length={props.length}
        value={value()}
        validationType={props.validationType}
        masked={props.masked}
        disabled={props.disabled}
        accessibilityLabel={props.accessibilityLabel}
        accessibilityState={{ disabled: props.disabled, invalid: props.invalid }}
        testID={props.testID}
        onChange={({ value: next }) => {
          if (props.value === undefined) draft.set(next);
          props.onChange?.(next);
        }}
        onComplete={({ value: next }) => props.onComplete?.(next)}
        cellStyle={{
          width: 36,
          height: 36,
          borderRadius: token("radius") as number,
          borderWidth: 1,
          borderColor: props.invalid ? token("destructive") : token("input"),
          backgroundColor: token("card"),
          color: token("foreground"),
        }}
      />
      {props.errorMessage ? <Text style={{ ...typography.caption, color: token("destructive") }}>{props.errorMessage}</Text> : null}
    </View>
  );
}

export interface SliderProps {
  value?: number | [number, number];
  defaultValue?: number | [number, number];
  onChange?: (value: number | [number, number]) => void;
  onChangeEnd?: (value: number | [number, number]) => void;
  min?: number;
  max?: number;
  step?: number;
  orientation?: "horizontal" | "vertical";
  disabled?: boolean;
  invalid?: boolean;
  accessibilityLabel?: string;
  testID?: string;
}

export function Slider(props: SliderProps) {
  const draft = signal<number | [number, number]>(props.defaultValue ?? (props.min ?? 0));
  const value = () => props.value ?? draft();

  return (
    <BaseSlider
      value={value()}
      min={props.min}
      max={props.max}
      step={props.step}
      axis={props.orientation ?? "horizontal"}
      disabled={props.disabled}
      accessibilityLabel={props.accessibilityLabel}
      accessibilityState={{ disabled: props.disabled, invalid: props.invalid }}
      testID={props.testID}
      onChange={({ value: next }) => {
        if (props.value === undefined) draft.set(next);
        props.onChange?.(next);
      }}
      onChangeEnd={({ value: next }) => props.onChangeEnd?.(next)}
      trackStyle={{ height: 24, justifyContent: "center" }}
      indicatorStyle={{ height: 6, borderRadius: 3, backgroundColor: token("secondary") }}
      rangeStyle={{ height: 6, borderRadius: 3, backgroundColor: token("primary") }}
      thumbStyle={{
        width: 16,
        height: 16,
        borderRadius: 8,
        borderWidth: 2,
        borderColor: token("primary"),
        backgroundColor: token("card"),
      }}
    />
  );
}

export interface ProgressProps {
  value?: number;
  indeterminate?: boolean;
  label?: string;
  status?: "idle" | "running" | "completed" | "failed";
  testID?: string;
}

export function Progress(props: ProgressProps) {
  const value = props.indeterminate ? undefined : props.value;
  return (
    <View style={{ gap: 4 }}>
      <BaseProgress
        value={value}
        indeterminate={props.indeterminate}
        accessibilityLabel={props.label}
        testID={props.testID}
        trackStyle={{ height: 8, borderRadius: 4, backgroundColor: token("secondary") }}
        indicatorStyle={{
          height: 8,
          borderRadius: 4,
          backgroundColor: props.status === "failed" ? token("destructive") : token("primary"),
        }}
      />
      {props.label ? <Text style={{ ...typography.caption, color: token("muted-foreground") }}>{props.label}</Text> : null}
    </View>
  );
}
