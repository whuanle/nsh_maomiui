import { useComponentStyles } from "../design/component-styles";
import { tw, type TailwindProps } from "../design/tailwind";
import { cleanup, signal, Text, token, View, type JSX, type ViewRef } from "nsh";
import { typography, useTheme } from "../design/theme";
import { componentPalette } from "../design/variants";
import { FieldContext, FormContext } from "./form-binding";
import { createForm, type FormInstance, type FormOptions, type ValidationProps } from "./validation";

export interface FormState {
  submitting: () => boolean;
  disabled: () => boolean;
  submit: () => Promise<void>;
  form: FormInstance;
}

export interface FormProps extends TailwindProps, FormOptions {
  form?: FormInstance;
  children: JSX.Element | ((state: FormState) => JSX.Element);
  accessibilityLabel?: string;
  testID?: string;
}

export function Form(source: FormProps) {
  const props = useComponentStyles("Form", source);
  const form = props.form ?? createForm();
  cleanup(form.connect(props));
  const { submitting, disabled, submit } = form;
  const scope = { form, disabled: () => !!props.disabled };
  const content = () => {
    const children = props.children;
    return typeof children === "function" ? children({ submitting, disabled, submit, form }) : children;
  };
  return (
    <FormContext.Provider value={scope}>
      <View class={tw(props)} role="group" accessibilityLabel={props.accessibilityLabel} accessibilityState={{ busy: submitting(), disabled: props.disabled }}
        testID={props.testID} style={{ gap: 12 }}>
        {content()}
      </View>
    </FormContext.Provider>
  );
}

export interface FormFieldBinding {
  readonly accessibilityLabel: string;
  readonly accessibilityDescribedBy: ViewRef | null;
  readonly invalid: boolean;
}

export interface FormFieldProps extends TailwindProps, ValidationProps {
  labelClass?: string;
  controlClass?: string;
  requiredClass?: string;
  initialValue?: unknown;
  layout?: "vertical" | "horizontal";
  labelWidth?: number;
  messageClass?: string;
  label: string;
  description?: string;
  errorMessage?: string;
  warningMessage?: string;
  children: JSX.Element | ((binding: FormFieldBinding) => JSX.Element);
}

export function FormField(source: FormFieldProps) {
  const props = useComponentStyles("FormField", source, "labelClass", "controlClass", "requiredClass", "messageClass");
  const theme = useTheme();
  const message = signal<ViewRef | null>(null);
  const control = signal<{ error(): string; warning(): string } | null>(null);
  const error = () => props.errorMessage || control()?.error();
  const warning = () => props.warningMessage || control()?.warning();
  const hint = () => error() || warning() || props.description;
  const required = () => props.required || props.rules?.some(rule => rule.required && !rule.warningOnly);
  const horizontal = () => props.layout === "horizontal";
  const binding: FormFieldBinding = {
    get accessibilityLabel() { return props.label; },
    get accessibilityDescribedBy() { return hint() ? message() : null; },
    get invalid() { return !!error(); },
  };
  const slot = { props, binding, attach: control.set, claimed: false };
  const content = () => {
    const children = props.children;
    return typeof children === "function" ? children(binding) : children;
  };
  return (
    <View class={tw(props)} style={{ gap: 6, flexDirection: horizontal() ? "row" : "column" }}>
      <View style={{ flexDirection: "row", gap: 4, width: horizontal() ? props.labelWidth ?? 88 : undefined }}>
        {required() ? <Text class={tw(props.requiredClass)} style={{ ...typography.body, color: token("destructive") }}>*</Text> : null}
        <Text class={tw(props.labelClass)} style={{ ...typography.body, flexShrink: 1, fontWeight: "600", color: token("foreground") }}>{props.label}</Text>
      </View>
      <View class={tw(props.controlClass)} style={{ gap: 6, flex: horizontal() ? 1 : undefined, minWidth: 0 }}>
        <FieldContext.Provider value={slot}>{content()}</FieldContext.Provider>
        <If when={!!hint()}>
          <Text ref={message.set} class={tw(props.messageClass)} role={error() ? "alert" : "text"} accessibilityLiveRegion="polite"
            style={{ ...typography.caption, color: error() ? token("destructive") :
              warning() ? componentPalette("gold", theme.appearance === "highContrast").ink : token("muted-foreground") }}>
            {hint()}
          </Text>
        </If>
      </View>
    </View>
  );
}
