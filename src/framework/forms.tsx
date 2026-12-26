import { signal, Text, token, View, type JSX, type ViewRef } from "nsh";
import { typography } from "./theme";

export interface FormState {
  submitting: () => boolean;
  submit: () => Promise<void>;
}

export interface FormProps {
  onSubmit: () => void | Promise<void>;
  validate?: () => boolean;
  children: (state: FormState) => JSX.Element;
  accessibilityLabel?: string;
  testID?: string;
}

export function Form(props: FormProps) {
  const submitting = signal(false);
  const submit = async () => {
    if (submitting() || props.validate?.() === false) return;
    submitting.set(true);
    try {
      await props.onSubmit();
    } finally {
      submitting.set(false);
    }
  };

  return (
    <View role="group" accessibilityLabel={props.accessibilityLabel} accessibilityState={{ busy: submitting() }}
      testID={props.testID} style={{ gap: 12 }}>
      {props.children({ submitting, submit })}
    </View>
  );
}

export interface FormFieldBinding {
  readonly accessibilityLabel: string;
  readonly accessibilityDescribedBy: ViewRef | null;
  readonly invalid: boolean;
}

export interface FormFieldProps {
  label: string;
  description?: string;
  errorMessage?: string;
  children: (binding: FormFieldBinding) => JSX.Element;
}

export function FormField(props: FormFieldProps) {
  const message = signal<ViewRef | null>(null);
  const binding: FormFieldBinding = {
    get accessibilityLabel() { return props.label; },
    get accessibilityDescribedBy() { return props.errorMessage || props.description ? message() : null; },
    get invalid() { return !!props.errorMessage; },
  };
  return (
    <View style={{ gap: 6 }}>
      <Text style={{ ...typography.body, fontWeight: "600", color: token("foreground") }}>{props.label}</Text>
      {props.children(binding)}
      <If when={!!props.errorMessage || !!props.description}>
        <Text ref={message.set} role={props.errorMessage ? "alert" : "text"}
          style={{ ...typography.caption, color: props.errorMessage ? token("destructive") : token("muted-foreground") }}>
          {props.errorMessage || props.description}
        </Text>
      </If>
    </View>
  );
}
