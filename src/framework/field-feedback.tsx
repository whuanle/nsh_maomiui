import { signal, Text, token, type ViewRef } from "nsh";
import { typography } from "./theme";

export interface FieldProps {
  disabled?: boolean;
  invalid?: boolean;
  errorMessage?: string;
  accessibilityLabel?: string;
  accessibilityDescribedBy?: ViewRef | null;
  testID?: string;
}

export function fieldFeedback(props: FieldProps) {
  const error = signal<ViewRef | null>(null);
  const invalid = () => !!(props.invalid || props.errorMessage);
  return {
    state: () => ({ invalid: invalid(), disabled: props.disabled }),
    border: () => token(invalid() ? "destructive" : "input"),
    describedBy: () => props.errorMessage ? error() : props.accessibilityDescribedBy,
    message: () => props.errorMessage ? (
      <Text ref={error.set} role="alert" style={{ ...typography.caption, color: token("destructive") }}>
        {props.errorMessage}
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
