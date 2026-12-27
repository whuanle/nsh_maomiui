import type { ValidationProps } from "../forms/validation";
import { tw, type TailwindProps } from "../design/tailwind";
import { signal, Text, token, type ViewRef, type ViewStyle } from "nsh";
import { typography, useTheme } from "../design/theme";
import { componentPalette, fieldVariantStyle, type ComponentColor, type ControlSize, type FieldVariant } from "../design/variants";

export interface FieldAppearance {
  color?: ComponentColor;
  variant?: FieldVariant;
  size?: ControlSize;
}

// Keep validation visible even on a field whose normal surface has no border.
export function fieldSurface(props: FieldAppearance & Pick<FieldProps, "invalid" | "errorMessage" | "disabled">,
  contrast: boolean, open = false): ViewStyle {
  const style: ViewStyle = {
    borderRadius: token("radius"), borderWidth: 1, borderColor: token("input"),
    backgroundColor: token("card"),
    ...fieldVariantStyle(props.variant, props.color, contrast),
  };
  if (props.disabled) style.backgroundColor = token("muted");
  const invalid = props.invalid || !!props.errorMessage;
  if (invalid || open) {
    style.borderColor = token(invalid ? "destructive" : "ring");
    if (style.borderWidth === 0 && !style.borderBottomWidth) style.borderBottomWidth = 1;
  }
  return style;
}

export interface FieldProps extends TailwindProps, ValidationProps {
  onBlur?: () => void;
  warningMessage?: string;
  errorClass?: string;
  disabled?: boolean;
  invalid?: boolean;
  errorMessage?: string;
  accessibilityLabel?: string;
  accessibilityDescribedBy?: ViewRef | null;
  testID?: string;
}

export function fieldFeedback(props: FieldProps & { validating?: boolean }) {
  const theme = useTheme();
  const error = signal<ViewRef | null>(null);
  const invalid = () => !!(props.invalid || props.errorMessage);
  return {
    state: () => ({ invalid: invalid(), disabled: props.disabled, busy: props.validating }),
    border: () => token(invalid() ? "destructive" : "input"),
    describedBy: () => props.errorMessage || props.warningMessage ? error() : props.accessibilityDescribedBy,
    message: () => props.errorMessage || props.warningMessage ? (
      <Text ref={error.set} role={props.errorMessage ? "alert" : "text"} accessibilityLiveRegion="polite" class={tw(props.errorClass)}
        style={{ ...typography.caption, color: props.errorMessage ? token("destructive") : componentPalette("gold", theme.appearance === "highContrast").ink }}>
        {props.errorMessage || props.warningMessage}
      </Text>
    ) : null,
  };
}

// NSH skips writes when a controlled prop is unchanged. Acknowledge a rejected
// native edit first, then restore the parent's value without remounting the field.
export function controlledDisplay<T>(value: () => T) {
  const echo = signal<T | undefined>(undefined);
  return {
    displayed: () => echo() === undefined ? value() : echo()!,
    reconcile(next: T) {
      if (value() === next) return;
      echo.set(next);
      queueMicrotask(() => echo.set(undefined));
    },
  };
}

export function stringField(props: { value?: string | null; defaultValue?: string; onChange?: (value: string) => void }, empty = () => "") {
  const draft = signal(props.defaultValue ?? empty());
  const value = () => props.value === undefined ? draft() : props.value ?? empty();
  const display = controlledDisplay(value);
  const change = (next: string) => {
    if (props.value === undefined) draft.set(next);
    props.onChange?.(next);
    display.reconcile(next);
  };
  return { value, change, displayed: display.displayed };
}
