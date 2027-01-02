import { bindControl } from "../forms/form-binding";
import { useComponentStyles } from "../design/component-styles";
import { useTemplate } from "../design/templates";
import { useCommandInput } from "../command-scope";
import type { CommandAction } from "../../runtime/commands";
import { useControlFocus, useFocusItem, type FocusItemOptions } from "./focus";
import { useErrorHandler } from "../../foundation/error-handler";
import { tw, focusRing, focusBorder, hasVariant, type TailwindProps } from "../design/tailwind";
import type { JSX, InputHostProps, InputStyle, ViewStyle } from "nsh";
import { useTheme, typography } from "../design/theme";
import { motionTokens } from "../design/motion";
import { useI18n } from "../design/i18n";
import { fieldFeedback, fieldSurface, stringField, type FieldAppearance, type FieldProps } from "./field-feedback";
import { computed, signal, Text, token, View } from "nsh";
import {
  Button as BaseButton,
  Checkbox as BaseCheckbox,
  Combobox as BaseCombobox,
  Input as BaseInput,
  NumberInput as BaseNumberInput,
  Radio as BaseRadio,
  RadioGroup as BaseRadioGroup,
  Select as BaseSelect,
  Switch as BaseSwitch,
} from "nsh/base";

import { componentPalette, type ControlSize, type ComponentColor } from "../design/variants";
export type { ControlSize } from "../design/variants";

const buttonFontSize = { small: 13, medium: 14, large: 16 };

export type ButtonColor = ComponentColor;
export type ButtonVariant = "solid" | "outlined" | "dashed" | "filled" | "text" | "link";

const buttonPresets = {
  primary: { color: "primary", variant: "solid" },
  secondary: { color: "default", variant: "outlined" },
  subtle: { color: "default", variant: "text" },
  danger: { color: "danger", variant: "solid" },
} as const;

export interface ButtonProps extends TailwindProps, FocusItemOptions {
  labelClass?: string;
  label: string;
  appearance?: keyof typeof buttonPresets;
  color?: ButtonColor;
  variant?: ButtonVariant;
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

export interface CommandButtonProps extends Omit<ButtonProps, "label" | "onPress"> {
  command: CommandAction;
  label?: string;
  onPress?: never;
}

function buttonProps(source: ButtonProps | CommandButtonProps): ButtonProps {
  if (!("command" in source)) return source;
  // Preserve reactive getters for the template, style rules and native control.
  return Object.defineProperties({}, {
    ...Object.getOwnPropertyDescriptors(source),
    label: { enumerable: true, get: () => source.label ?? source.command.label() },
    loading: { enumerable: true, get: () => source.loading || source.command.busy() },
    disabled: { enumerable: true, get: () => source.disabled || !source.command.enabled() },
    selected: { enumerable: true, get: () => source.selected ?? source.command.definition.checked?.() },
    onPress: { enumerable: true, value: () => { void source.command.execute(); } },
  }) as ButtonProps;
}

export function Button(source: ButtonProps | CommandButtonProps) {
  const props = useComponentStyles("Button", buttonProps(source), "labelClass");
  const template = useTemplate("Button");
  const theme = useTheme();
  const i18n = useI18n();
  const disabled = () => !!(props.disabled || props.loading);
  const focus = useControlFocus(props, disabled);
  const preset = () => buttonPresets[props.appearance ?? "primary"];
  const variant = () => props.variant ?? preset().variant;
  const colors = computed(() => {
    if (disabled()) {
      return { fill: token("muted"), border: token("border"), label: token("muted-foreground"), hover: undefined };
    }
    const color = props.color ?? preset().color;
    const { ink, onSolid, fill, softInk } = componentPalette(color, theme.appearance === "highContrast");
    const neutral = color === "default";
    const tint = (percent: number) => `color-mix(in srgb, ${ink} ${percent}%, ${token("card")})`;
    switch (variant()) {
      case "solid":
        return { fill: ink, border: ink, label: onSolid, hover: { opacity: 0.92 } };
      case "outlined":
      case "dashed":
        return { fill: token("card"), border: neutral ? token("border") : ink, label: ink,
          hover: neutral ? { backgroundColor: token("secondary"), borderColor: token("primary") }
            : { backgroundColor: tint(4) } };
      case "filled":
        return { fill, border: "transparent",
          label: softInk, hover: { backgroundColor: tint(15) } };
      case "text":
        return { fill: "transparent", border: "transparent", label: ink,
          hover: { backgroundColor: neutral ? token("accent") : tint(4) } };
      case "link":
        return { fill: "transparent", border: "transparent", label: ink, hover: { opacity: 0.8 } };
    }
  });
  const style = (): ViewStyle => ({
    transitionProperty: "opacity, transform, background-color, border-color",
    transitionDuration: theme.motion === "normal" ? (theme.transitions.control ?? motionTokens.control) : 0,
    transitionTimingFunction: "ease-out",
    maxWidth: "100%",
    height: theme.metrics.control[props.size ?? "medium"],
    paddingHorizontal: theme.metrics.paddingX[props.size ?? "medium"],
    borderRadius: token("radius"),
    borderCurve: "continuous",
    borderWidth: 1,
    borderStyle: variant() === "dashed" ? "dashed" : "solid",
    borderColor: colors().border,
    boxShadow: !disabled() && (variant() === "solid" || variant() === "outlined") ? "0 2px 3px #10204016" : "none",
    backgroundColor: colors().fill,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  });
  const content = () => (
    <>
      {props.iconStart}
      <Text class={tw(props.labelClass)} style={{ ...typography.body, fontSize: buttonFontSize[props.size ?? "medium"],
        flexShrink: 1, fontWeight: "500", color: colors().label, numberOfLines: 1,
        textDecorationLine: variant() === "link" ? "underline" : "none" }}>
        {props.loading ? i18n.t("common.loading") : props.label}
      </Text>
      {props.iconEnd}
    </>
  );
  const reportError = useErrorHandler();
  return focus.wrap(
    <BaseButton
      ref={focus.ref}
      class={tw(props, focusBorder)}
      disabled={disabled()}
      busy={props.loading}
      selected={props.selected}
      expanded={props.expanded}
      hasPopup={props.hasPopup}
      onPress={() => {
        if (disabled()) return;
        try {
          const result: unknown = props.onPress?.();
          if (result instanceof Promise) void result.catch(reportError);
        } catch (error) {
          reportError(error);
        }
      }}
      testID={props.testID}
      accessibilityLabel={props.accessibilityLabel ?? props.label}
      accessibilityHint={props.loading ? i18n.t("common.loading") : props.accessibilityHint}
      tooltip={props.tooltip}
      style={style()}
      hoverStyle={hasVariant(props, "hover") ? undefined : colors().hover}
      activeStyle={disabled() || hasVariant(props, "active") ? undefined : theme.motion === "reduced" ? { opacity: 0.84 } : { opacity: 0.84, transform: [{ scale: 0.98 }] }}
    >
      {template() ? template()!(props, content) : content()}
    </BaseButton>
  );
}

export type ChoiceVariant = "default" | "outlined" | "filled" | "solid";

interface ChoiceProps extends TailwindProps {
  color?: ComponentColor;
  size?: ControlSize;
  variant?: ChoiceVariant;
  labelClass?: string;
  indicatorClass?: string;
  markClass?: string;
}

const indicatorSize = { small: 14, medium: 16, large: 20 };

function choiceStyles(props: ChoiceProps, selected: () => boolean) {
  const theme = useTheme();
  const size = () => props.size ?? "medium";
  const diameter = () => indicatorSize[size()];
  const palette = computed(() => componentPalette(props.color ?? "primary", theme.appearance === "highContrast"));
  const solid = () => selected() && props.variant === "solid";
  const surface = (): ViewStyle | undefined => {
    if (!props.variant || props.variant === "default") return undefined;
    const { ink, fill } = palette();
    return {
      minHeight: theme.metrics.control[size()], paddingHorizontal: theme.metrics.paddingX[size()],
      borderRadius: token("radius"), borderWidth: 1, borderColor: selected() ? ink : token("border"),
      backgroundColor: solid() ? ink : selected() && props.variant === "filled" ? fill : token("card"),
    };
  };
  return {
    surface, diameter,
    label: () => solid() ? palette().onSolid : selected() && props.variant === "filled" ? palette().softInk
      : selected() && props.variant === "outlined" ? palette().ink : token("foreground"),
    indicator: () => ({
      transitionProperty: "colors",
      transitionDuration: theme.motion === "normal" ? motionTokens.color : 0,
      width: diameter(), height: diameter(),
      borderColor: solid() ? palette().onSolid : selected() ? palette().ink : token("input"),
      backgroundColor: solid() ? palette().onSolid : selected() ? palette().ink : token("card"),
    }),
    mark: () => solid() ? palette().ink : palette().onSolid,
  };
}

export interface CheckboxProps extends ChoiceProps, FieldProps, FocusItemOptions {
  checked?: boolean;
  defaultChecked?: boolean;
  indeterminate?: boolean;
  label?: string;
  children?: JSX.Element;
  onChange?: (checked: boolean) => void;
}

export function Checkbox(source: CheckboxProps) {
  const props = bindControl(useComponentStyles("Checkbox", source, "labelClass", "indicatorClass", "markClass", "errorClass"), false, "checked");
  const field = fieldFeedback(props);
  const draft = signal(props.defaultChecked ?? false);
  const checked = () => props.checked ?? draft();
  const mark = () => props.indeterminate ? "−" : checked() ? "✓" : "";
  const choice = choiceStyles(props, () => !!props.indeterminate || checked());
  const focus = useControlFocus(props);
  return (
    <View onFocusOut={props.onBlur} style={{ gap: 4 }}>
      {focus.wrap(<BaseCheckbox ref={node => { props.fieldRef?.(node); focus.ref?.(node); }}
        checked={checked()}
        indeterminate={props.indeterminate}
        disabled={props.disabled}
        invalid={field.state().invalid}
        onChange={({ checked: next }) => {
          if (props.disabled) return;
          if (props.checked === undefined) draft.set(next);
          props.onChange?.(next);
        }}
        testID={props.testID}
        accessibilityLabel={props.accessibilityLabel ?? props.label}
        accessibilityDescribedBy={field.describedBy()}
        accessibilityState={field.state()}
        class={tw(props, "flex-row items-center gap-2 disabled:opacity-50! " + focusRing)}
        style={choice.surface()}
        indicatorClass={tw(props.indicatorClass, "items-center justify-center rounded-[4px] border")}
        indicatorStyle={choice.indicator()}
        indicator={<Text class={tw(props.markClass)} style={{ fontSize: choice.diameter() - 4, lineHeight: choice.diameter(), fontWeight: "700", color: choice.mark() }}>{mark()}</Text>}
        children={props.children ?? (props.label ? <Text class={tw(props.labelClass)} style={{ ...typography.body, color: choice.label() }}>{props.label}</Text> : undefined)}
      />)}
      {field.message()}
    </View>
  );
}

export interface SwitchProps extends FieldProps, FocusItemOptions {
  color?: ComponentColor;
  size?: ControlSize;
  loading?: boolean;
  loadingClass?: string;
  labelClass?: string;
  trackClass?: string;
  thumbClass?: string;
  checked?: boolean;
  defaultChecked?: boolean;
  disabled?: boolean;
  label?: string;
  description?: string;
  onChange?: (checked: boolean) => void;
  testID?: string;
}

export function Switch(source: SwitchProps) {
  const props = bindControl(useComponentStyles("Switch", source, "errorClass", "loadingClass", "labelClass", "trackClass", "thumbClass"), false, "checked");
  const template = useTemplate("Switch");
  const theme = useTheme();
  const i18n = useI18n();
  const palette = computed(() => componentPalette(props.color ?? "primary", theme.appearance === "highContrast"));
  const layout = useTemplate("SwitchLayout");
  const draft = signal(props.defaultChecked ?? false);
  const checked = () => props.checked ?? draft();
  const geometry = computed(() => {
    const normal = indicatorSize[props.size ?? "medium"];
    const custom = layout()?.({ size: props.size, checked: checked() }, theme.density);
    const { width, height, thumbWidth, inset } = custom ?? {
      width: normal * 2 + 10, height: normal + 8, thumbWidth: normal, inset: 4,
    };
    const stroke = custom ? custom.borderWidth ?? 0 : 1;
    return { width, height, stroke, thumbWidth, thumbHeight: height - 2 * inset,
      offset: inset - stroke, travel: width - thumbWidth - 2 * inset };
  });
  const disabled = () => !!(props.loading || props.disabled);
  const field = fieldFeedback(props);
  const focus = useControlFocus(props, disabled);
  const content = () => (
    <>
      {props.label ? <Text class={tw(props.labelClass)} style={{ ...typography.body, color: token("foreground") }}>{props.label}</Text> : undefined}
      {props.loading ? <Text accessibilityLiveRegion="polite" class={tw(props.loadingClass)} style={{ ...typography.caption, color: token("muted-foreground") }}>{i18n.t("common.loading")}</Text> : null}
    </>
  );
  const control = focus.wrap(
    <BaseSwitch ref={node => { props.fieldRef?.(node); focus.ref?.(node); }}
      class={tw(props, focusRing + " checked:opacity-100! disabled:opacity-50!")}
      checked={checked()}
      disabled={disabled()}
      onChange={({ checked: next }) => {
        if (disabled()) return;
        if (props.checked === undefined) draft.set(next);
        props.onChange?.(next);
      }}
      testID={props.testID}
      accessibilityLabel={props.accessibilityLabel ?? props.label}
      accessibilityDescribedBy={field.describedBy()} accessibilityState={{ ...field.state(), checked: checked() }}
      accessibilityHint={props.loading ? i18n.t("common.loading") : props.description}
      style={{ flexDirection: "row", alignItems: "center", gap: 8 }}
      trackClass={tw(props.trackClass)} trackStyle={{
        transitionProperty: "colors",
        transitionDuration: theme.motion === "normal" ? (theme.transitions.control ?? motionTokens.control) : 0,
        width: geometry().width,
        height: geometry().height,
        borderRadius: geometry().height / 2,
        borderWidth: geometry().stroke,
        borderColor: checked() ? palette().ink : token("border"),
        backgroundColor: checked() ? palette().ink : token("secondary"),
      }}
      thumbClass={tw(props.thumbClass)} thumbStyle={{
        transitionProperty: "transform, background-color",
        transitionDuration: theme.motion === "normal" ? (theme.transitions.control ?? motionTokens.control) : 0,
        transitionTimingFunction: "ease-out",
        position: "absolute",
        left: geometry().offset,
        top: geometry().offset,
        width: geometry().thumbWidth,
        height: geometry().thumbHeight,
        borderRadius: geometry().thumbHeight / 2,
        backgroundColor: checked() ? palette().onSolid : token("foreground"),
        transform: [{ translateX: checked() ? geometry().travel : 0 }],
      }}
    >
      {template() ? template()!(Object.create(props, { checked: { get: checked } }), content) : content()}
    </BaseSwitch>
  );
  if (!props.fieldRef && !props.onBlur && !("errorMessage" in source || "warningMessage" in source)) return control;
  return <View onFocusOut={props.onBlur} style={{ gap: 4 }}>{control}{field.message()}</View>;
}

export interface RadioOption<T extends string> {
  value: T;
  label: string;
  disabled?: boolean;
}

export interface RadioProps<T extends string = string> extends ChoiceProps {
  name: string;
  value: T;
  checked: boolean;
  label?: string;
  disabled?: boolean;
  onChange: (value: T) => void;
  testID?: string;
}

export function Radio<T extends string>(source: RadioProps<T>) {
  const props = useComponentStyles("Radio", source, "labelClass", "indicatorClass", "markClass");
  const choice = choiceStyles(props, () => props.checked);
  const dot = () => Math.round(choice.diameter() * 0.4);
  return (
    <BaseRadio
      checked={props.checked}
      disabled={props.disabled}
      onChange={({ checked }) => {
        if (checked && !props.disabled) props.onChange(props.value);
      }}
      testID={props.testID}
      accessibilityLabel={props.label ?? props.value}
      class={tw(props, "flex-row items-center gap-2 " + focusRing + " disabled:opacity-50!")}
      style={choice.surface()}
    >
      <View
        class={tw(props.indicatorClass)}
        style={{
          ...choice.indicator(),
          borderRadius: choice.diameter() / 2,
          borderWidth: 1,
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        {props.checked ? <View class={tw(props.markClass)} style={{ width: dot(), height: dot(), borderRadius: dot() / 2, backgroundColor: choice.mark() }} /> : null}
      </View>
      {props.label ? <Text class={tw(props.labelClass)} style={{ ...typography.body, color: choice.label() }}>{props.label}</Text> : null}
    </BaseRadio>
  );
}

export interface RadioGroupProps<T extends string = string> extends ChoiceProps, FieldProps {
  itemClass?: string;
  value?: T | null;
  defaultValue?: T | null;
  options: readonly RadioOption<T>[];
  orientation?: "horizontal" | "vertical";
  onChange?: (value: T) => void;
}

export function RadioGroup<T extends string>(source: RadioGroupProps<T>) {
  const props = bindControl(useComponentStyles("RadioGroup", source,
    "itemClass", "labelClass", "indicatorClass", "markClass", "errorClass"), null);
  const field = fieldFeedback(props);
  const draft = signal<T | null>(props.defaultValue ?? null);
  const value = () => props.value === undefined ? draft() : props.value;
  const orientation = () => props.orientation ?? "vertical";

  return (
    <View onFocusOut={props.onBlur} style={{ gap: 4 }}>
      <BaseRadioGroup ref={node => props.fieldRef?.(node)}
        class={tw(props)}
        axis={orientation()}
        accessibilityLabel={props.accessibilityLabel}
        accessibilityDescribedBy={field.describedBy()}
        testID={props.testID}
        style={{ flexDirection: orientation() === "horizontal" ? "row" : "column",
          flexWrap: orientation() === "horizontal" ? "wrap" : "nowrap", gap: 8 }}
        accessibilityState={field.state()}
      >
        {props.options.map((option) => (
          <Radio
            class={props.itemClass} labelClass={props.labelClass} indicatorClass={props.indicatorClass}
            color={props.color} variant={props.variant} size={props.size} markClass={props.markClass}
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
      {field.message()}
    </View>
  );
}

export interface TextFieldProps extends FieldProps, FieldAppearance, FocusItemOptions, Pick<InputHostProps,
  "autoFocus" | "submitBehavior" | "pasteBehavior" | "onPaste" | "selectedRange" | "onSelectionChange" |
  "onCompositionChange" | "onContentSizeChange" | "returnKeyType" | "keyboardType" | "autoComplete" |
  "autoCapitalize" | "autoCorrect" | "selectTextOnFocus"> {
  inputAccessoryViewID?: string;
  pasteMaxSize?: number;
  labelClass?: string;
  descriptionClass?: string;
  countClass?: string;
  showCount?: boolean;
  rows?: number;
  value?: string | null;
  defaultValue?: string;
  onChange?: (value: string) => void;
  placeholder?: string;
  /** Override the theme hint color on a custom input surface. */
  placeholderColor?: InputStyle["placeholderColor"];
  label?: string;
  description?: string;
  readOnly?: boolean;
  type?: "text" | "password" | "search" | "email" | "url";
  multiline?: boolean;
  maxLength?: number;
  onSubmit?: (value: string) => void;
}

export function TextField(source: TextFieldProps) {
  const props = bindControl(useComponentStyles("TextField", source, "labelClass", "descriptionClass", "countClass", "errorClass"), "");
  const { value, change, displayed } = stringField(props);
  const searchIcon = useTemplate("SearchIcon");
  const floatingLabel = useTemplate("FloatingLabel");
  const inlineLabel = () => !!props.label && props.type !== "search" && !!floatingLabel();
  const focused = signal(false);
  const field = fieldFeedback(props);
  let composing = false;
  const commandInput = useCommandInput();
  const focus = useFocusItem(props);
  const keyboardType = () => props.type === "email" ? "email-address" : props.type === "url" ? "url" : "default";
  const theme = useTheme();
  const size = () => props.size ?? "medium";
  const count = () => Array.from(value()).length + (props.maxLength === undefined ? "" : " / " + props.maxLength);
  const style = (): InputStyle => ({
    height: props.multiline ? (props.rows === undefined ? theme.metrics.row[size()] * 2 :
      Math.max(1, Math.floor(props.rows)) * typography.body.lineHeight + theme.metrics.paddingX[size()] * 2 + 2) : theme.metrics.control[size()],
    paddingHorizontal: theme.metrics.paddingX[size()],
    paddingVertical: props.multiline ? (props.rows === undefined ? 8 : theme.metrics.paddingX[size()]) : 0,
    ...fieldSurface(props, theme.appearance === "highContrast"),
    borderCurve: "continuous",
    color: token("foreground"),
    placeholderColor: props.placeholderColor ?? token("muted-foreground"),
    caretColor: token("ring"),
    ...typography.body,
  });
  return (
    <View style={{ gap: 4 }}>
      {props.label && !inlineLabel() ? <Text class={tw(props.labelClass)} style={{ ...typography.body, fontWeight: "500", color: token("foreground") }}>{props.label}</Text> : null}
      <View>
        <BaseInput ref={node => { props.fieldRef?.(node); focus.ref(node); }}
          onFocus={() => { focused.set(true); focus.onFocus(); }}
          onBlur={() => {
            focused.set(false);
            focus.onBlur();
            composing = false;
            commandInput?.(false);
            props.onBlur?.();
          }}
          class={tw(props, (field.state().invalid ? focusRing : focusBorder) + " disabled:opacity-50!")}
          autoFocus={props.autoFocus}
          value={displayed()}
          defaultValue={props.value === undefined ? props.defaultValue : undefined}
          placeholder={inlineLabel() && !focused() ? undefined : props.placeholder}
          masked={props.type === "password"}
          keyboardType={props.keyboardType ?? keyboardType()}
          returnKeyType={props.returnKeyType}
          autoComplete={props.autoComplete}
          autoCapitalize={props.autoCapitalize}
          autoCorrect={props.autoCorrect}
          selectTextOnFocus={props.selectTextOnFocus}
          ios={{ inputAccessoryViewID: props.inputAccessoryViewID }}
          multiline={props.multiline}
          onContentSizeChange={props.onContentSizeChange}
          submitBehavior={props.submitBehavior}
          selectedRange={props.selectedRange}
          onSelectionChange={props.onSelectionChange}
          onCompositionChange={event => {
            composing = event.composing;
            commandInput?.(composing);
            props.onCompositionChange?.(event);
          }}
          pasteBehavior={props.pasteBehavior}
          pasteMaxSize={props.pasteMaxSize}
          onPaste={props.onPaste}
          maxLength={props.maxLength}
          readonly={props.readOnly}
          disabled={props.disabled}
          testID={props.testID}
          accessibilityLabel={props.accessibilityLabel ?? props.label}
          accessibilityHint={props.description}
          accessibilityDescribedBy={field.describedBy()}
          accessibilityState={field.state()}
          onChange={({ value: next }) => {
            if (!props.disabled && !props.readOnly) change(next);
          }}
          onSubmit={() => {
            if (composing || props.disabled || props.readOnly || !props.onSubmit) return;
            const submit = () => props.onSubmit?.(value());
            if (props.validateSubmit) props.validateSubmit(submit);
            else submit();
          }}
          style={style()}
        />
        <If when={inlineLabel()}>
          <View accessibilityElementsHidden style={{ position: "absolute", start: 0, end: 0, top: 0, bottom: 0, pointerEvents: "none" }}>
            {floatingLabel()!(props, { focused: focused(), populated: displayed().length > 0, density: theme.density })}
          </View>
        </If>
        <If when={props.type === "search" && !!searchIcon()}>
          <View accessibilityElementsHidden style={{ position: "absolute", start: 0, end: 0, top: 0, bottom: 0, justifyContent: "center", pointerEvents: "none" }}>
            {searchIcon()!(props)}
          </View>
        </If>
      </View>
      {props.description ? <Text class={tw(props.descriptionClass)} style={{ ...typography.caption, color: token("muted-foreground") }}>{props.description}</Text> : null}
      {props.showCount ? <Text class={tw(props.countClass)} style={{ ...typography.caption, color: token("muted-foreground"), alignSelf: "flex-end" }}>{count()}</Text> : null}
      {field.message()}
    </View>
  );
}

export interface TextAreaProps extends Omit<TextFieldProps, "type" | "multiline"> {}

export function TextArea(source: TextAreaProps) {
  const props = useComponentStyles("TextArea", source, "labelClass", "descriptionClass", "countClass", "errorClass");
  // Keep reactive fields and slots intact when adding the multiline defaults.
  return TextField(Object.defineProperties({}, {
    ...Object.getOwnPropertyDescriptors(props),
    multiline: { enumerable: true, value: true },
    rows: { enumerable: true, get: () => props.rows ?? 3 },
  }));
}

export interface SelectOption<T extends string = string> {
  value: T;
  title: string;
  disabled?: boolean;
  group?: string;
}

interface OptionFieldProps<T extends string> extends FieldProps, FieldAppearance {
  popupClass?: string;
  itemClass?: string;
  listClass?: string;
  groupClass?: string;
  clearButtonClass?: string;
  clearButton?: JSX.Element;
  clearButtonAccessibilityLabel?: string;
  empty?: JSX.Element;
  value?: T | null;
  defaultValue?: T | null;
  onChange?: (value: T | null) => void;
  items: readonly SelectOption<T>[];
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean, reason: string) => void;
  query?: string;
  onQueryChange?: (query: string) => void;
  cleanable?: boolean;
  placeholder?: string;
}

export interface SelectProps<T extends string = string> extends OptionFieldProps<T> {
  triggerClass?: string;
  labelClass?: string;
  arrowClass?: string;
  searchClass?: string;
  searchPlaceholder?: string;
  searchAccessibilityLabel?: string;
  searchTestID?: string;
  searchable?: boolean;
}

// Resolve expansion before applying style rules so an uncontrolled popup
// exposes the same state to a kit as one controlled by the application.
function withPopupState<P extends Pick<OptionFieldProps<string>, "open" | "defaultOpen" | "onOpenChange" | "disabled">>(source: P): P {
  const draft = signal(source.defaultOpen ?? false);
  return Object.defineProperties({}, {
    ...Object.getOwnPropertyDescriptors(source),
    open: { enumerable: true, get: () => !source.disabled && (source.open ?? draft()) },
    onOpenChange: { enumerable: true, value: (next: boolean, reason: string) => {
      if (source.open === undefined) draft.set(next);
      source.onOpenChange?.(next, reason);
    } },
  }) as P;
}

function optionField<T extends string>(props: OptionFieldProps<T>) {
  const i18n = useI18n();
  const content = useTemplate("OptionContent");
  const renderItem = () => props.color ? undefined : content();
  const draftValue = signal<T | null>(props.defaultValue ?? null);
  const draftQuery = signal("");
  const value = () => props.value === undefined ? draftValue() : props.value;
  const open = () => !props.disabled && !!props.open;
  const query = () => props.query ?? draftQuery();
  const change = (next: string | null) => {
    if (props.disabled) return;
    if (props.value === undefined) draftValue.set(next as T | null);
    props.onChange?.(next as T | null);
  };
  const changeOpen = ({ open: next, reason }: { open: boolean; reason: string }) => {
    if (props.disabled && next) return;
    props.onOpenChange?.(next, reason);
  };
  const changeQuery = ({ query: next }: { query: string }) => {
    if (props.disabled) return;
    if (props.query === undefined) draftQuery.set(next);
    props.onQueryChange?.(next);
  };
  const theme = useTheme();
  const itemClass = (defaults?: string) => {
    if (!props.color) return tw(props.itemClass, defaults);
    const { ink, onSolid } = componentPalette(props.color, theme.appearance === "highContrast");
    return tw(props.itemClass, `focus:bg-accent selected:bg-[${ink}]! selected:text-[${onSolid}]!`);
  };
  const clearLabel = () => props.clearButtonAccessibilityLabel ?? i18n.t("common.clear");
  const clearButton = () => props.clearButton ?? <Text style={{ ...typography.subtitle, color: token("foreground") }}>×</Text>;
  const empty = () => props.empty === undefined
    ? <Text style={{ ...typography.body, padding: 8, color: token("muted-foreground") }}>{i18n.t("select.empty")}</Text>
    : props.empty;
  return { value, open, query, change, changeOpen, changeQuery, theme, itemClass, renderItem, clearLabel, clearButton, empty, i18n, field: fieldFeedback(props) };
}

export function Select<T extends string>(source: SelectProps<T>) {
  const props = bindControl(useComponentStyles("Select", withPopupState(source),
    "triggerClass", "labelClass", "arrowClass", "searchClass", "popupClass", "itemClass", "listClass", "groupClass", "clearButtonClass", "errorClass"), null);
  const { value, open, query, change, changeOpen, changeQuery, theme, itemClass, renderItem, field, clearLabel, clearButton, empty, i18n } = optionField(props);
  const title = () => props.items.find((item) => item.value === value())?.title ?? props.placeholder ?? i18n.t("common.choose");

  const arrow = useTemplate("SelectArrow");
  const popup = useTemplate("SelectPopup");
  const defaultArrow = () => <Text accessibilityElementsHidden class={tw(props.arrowClass)}
    style={{ ...typography.caption, color: token("muted-foreground") }}>▾</Text>;

  return (
    <View onFocusOut={props.onBlur} style={{ gap: 4 }}>
      <BaseSelect ref={node => props.fieldRef?.(node)}
        class={tw(props, focusRing + " flex-row items-center")}
        cover={popup()?.cover} offset={popup()?.offset}
        items={[...props.items]}
        value={value()}
        open={open()}
        query={query()}
        searchable={props.searchable}
        searchClass={tw(props.searchClass)} searchPlaceholder={props.searchPlaceholder ?? i18n.t("select.search")}
        searchAccessibilityLabel={props.searchAccessibilityLabel ?? props.searchPlaceholder ?? i18n.t("select.search")} searchTestID={props.searchTestID}
        listClass={tw(props.listClass)} groupClass={tw(props.groupClass)} empty={empty()}
        clearButtonClass={tw(props.clearButtonClass, "size-7 items-center justify-center")}
        clearButtonAccessibilityLabel={clearLabel()} clearButton={clearButton()}
        disabled={props.disabled}
        cleanable={props.cleanable}
        placeholder={props.placeholder ?? i18n.t("common.choose")}
        testID={props.testID}
        accessibilityLabel={props.accessibilityLabel}
        accessibilityDescribedBy={field.describedBy()} accessibilityState={field.state()}
        onChange={({ value: next }) => change(next)}
        onOpenChange={changeOpen} onQueryChange={changeQuery}
        trigger={
          <View class={tw(props.triggerClass)}
            style={{
              height: theme.metrics.control[props.size ?? "medium"],
              minWidth: 180,
              paddingHorizontal: theme.metrics.paddingX[props.size ?? "medium"],
              ...fieldSurface(props, theme.appearance === "highContrast", open()),
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 8,
            }}
          >
            <Text testID={props.testID ? props.testID + ":value" : undefined}
              class={tw(props.labelClass)} style={{ flex: 1, ...typography.body, color: value() === null ? token("muted-foreground") : token("foreground") }}>{title()}</Text>
            {arrow() ? arrow()!({ size: props.size, arrowClass: props.arrowClass, disabled: props.disabled, open: open() }, defaultArrow) : defaultArrow()}
          </View>
        }
        popupClass={tw(props.popupClass)} popupStyle={{ backgroundColor: token("popover"), borderColor: token("border") }}
        itemStyle={{ ...typography.body, height: theme.metrics.row.medium, paddingHorizontal: theme.metrics.paddingX.medium, color: token("foreground") }}
        renderItem={renderItem()} itemClass={itemClass("focus:bg-accent selected:bg-accent")}
      />
      {field.message()}
    </View>
  );
}

export interface ComboboxProps<T extends string = string> extends OptionFieldProps<T> {
  inputClass?: string;
  inputTestID?: string;
  prefix?: JSX.Element;
  suffix?: JSX.Element;
  footer?: JSX.Element;
  footerClass?: string;
}

function editorStyle(props: FieldProps & FieldAppearance, theme: ReturnType<typeof useTheme>, open = false): InputStyle {
  return {
    height: props.size ? theme.metrics.control[props.size] : 32,
    paddingHorizontal: props.size ? theme.metrics.paddingX[props.size] : 10,
    ...fieldSurface(props, theme.appearance === "highContrast", open),
    color: token("foreground"), placeholderColor: token("muted-foreground"), fontSize: 13,
  };
}

export function Combobox<T extends string>(source: ComboboxProps<T>) {
  const props = bindControl(useComponentStyles("Combobox", withPopupState(source),
    "inputClass", "footerClass", "popupClass", "itemClass", "listClass", "groupClass", "clearButtonClass", "errorClass"), null);
  const { value, open, query, change, changeOpen, changeQuery, theme, itemClass, renderItem, field, clearLabel, clearButton, empty, i18n } = optionField(props);
  const disclosure = useTemplate("ComboboxDisclosure");
  const suffix = () => props.suffix ?? disclosure()?.({
    open: open(), disabled: !!props.disabled, label: i18n.t("common.choose"),
    testID: props.testID ? props.testID + ":disclosure" : undefined,
    toggle: () => changeOpen({ open: !open(), reason: "trigger" }),
  });
  return (
    <View onFocusOut={props.onBlur} style={{ gap: 4 }}>
      <BaseCombobox ref={node => props.fieldRef?.(node)}
        class={tw(props, "flex-row items-center")}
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
        accessibilityDescribedBy={field.describedBy()} accessibilityState={field.state()}
        onChange={({ value: next }) => change(next[0] ?? null)}
        onOpenChange={changeOpen} onQueryChange={changeQuery}
        listClass={tw(props.listClass)} groupClass={tw(props.groupClass)} empty={empty()}
        clearButtonClass={tw(props.clearButtonClass, "size-7 items-center justify-center")}
        clearButtonAccessibilityLabel={clearLabel()} clearButton={clearButton()}
        prefix={props.prefix} suffix={suffix()} footer={props.footer} footerClass={tw(props.footerClass)}
        inputClass={tw(props.inputClass, "flex-1")} inputTestID={props.inputTestID} inputStyle={editorStyle(props, theme, open())}
        popupClass={tw(props.popupClass)} popupStyle={{ backgroundColor: token("popover"), borderColor: token("border") }}
        renderItem={renderItem()} itemClass={itemClass()} itemStyle={{ ...typography.body, color: token("foreground") }}
      />
      {field.message()}
    </View>
  );
}

export interface NumberInputProps extends FieldProps, FieldAppearance {
  inputClass?: string;
  prefix?: JSX.Element;
  suffix?: JSX.Element;
  controlsRight?: boolean;
  controlsClass?: string;
  incrementButton?: JSX.Element;
  decrementButton?: JSX.Element;
  incrementButtonClass?: string;
  decrementButtonClass?: string;
  value?: number | null;
  defaultValue?: number | null;
  onChange?: (value: number | null) => void;
  onChangeEnd?: (value: number | null) => void;
  min?: number | null;
  max?: number | null;
  step?: number;
  readOnly?: boolean;
  placeholder?: string;
}

export function NumberInput(source: NumberInputProps) {
  const props = bindControl(useComponentStyles("NumberInput", source,
    "inputClass", "controlsClass", "incrementButtonClass", "decrementButtonClass", "errorClass"), null);
  const field = fieldFeedback(props);
  const theme = useTheme();
  const draft = signal<number | null>(props.defaultValue ?? null);
  const value = () => props.value === undefined ? draft() : props.value;

  let editing = false;
  const stepClass = () => "items-center justify-center rounded hover:bg-accent disabled:opacity-40 min-w-7 " +
    (props.controlsRight ? "min-h-5" : "min-h-7");
  const commit = () => {
    if (!editing || props.disabled || props.readOnly) return;
    editing = false;
    props.onChangeEnd?.(value());
  };

  return (
    <View style={{ gap: 4 }}>
      <BaseNumberInput ref={node => props.fieldRef?.(node)}
        prefix={props.prefix} suffix={props.suffix} controlsRight={props.controlsRight} controlsClass={tw(props.controlsClass)}
        incrementButton={props.incrementButton ?? <Text style={{ ...typography.subtitle, color: token("foreground") }}>+</Text>}
        decrementButton={props.decrementButton ?? <Text style={{ ...typography.subtitle, color: token("foreground") }}>−</Text>}
        incrementButtonClass={tw(props.incrementButtonClass, stepClass())} decrementButtonClass={tw(props.decrementButtonClass, stepClass())}
        class={tw(props, "flex-row items-center")}
        value={value()}
        min={props.min}
        max={props.max}
        step={props.step}
        disabled={props.disabled}
        readonly={props.readOnly}
        placeholder={props.placeholder}
        accessibilityLabel={props.accessibilityLabel}
        accessibilityDescribedBy={field.describedBy()} accessibilityState={field.state()}
        testID={props.testID}
        onChange={({ value: next }) => {
          if (props.disabled || props.readOnly) return;
          editing = true;
          if (props.value === undefined) draft.set(next);
          props.onChange?.(next);
        }}
        onSubmit={commit}
        onBlur={() => { commit(); props.onBlur?.(); }}
        inputClass={tw(props.inputClass, "flex-1 text-center")} inputStyle={editorStyle(props, theme)}
      />
      {field.message()}
    </View>
  );
}

export { OtpInput, Slider, Progress, type OtpInputProps, type SliderProps, type ProgressProps } from "./inputs";
