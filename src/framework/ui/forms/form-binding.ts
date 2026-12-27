import { cleanup, context, effect, untracked, type ViewRef } from "nsh";
import { useI18n } from "../design/i18n";
import { createForm, type FormInstance, type ValidationProps } from "./validation";
import type { FormFieldBinding, FormFieldProps } from "./forms";

export const FormContext = context<{ form: FormInstance; disabled: () => boolean } | null>(null);
export const FieldContext = context<{
  props: FormFieldProps;
  binding: FormFieldBinding;
  attach: (control: { error(): string; warning(): string } | null) => void;
  claimed: boolean;
} | null>(null);

interface Bindable extends ValidationProps {
  accessibilityLabel?: string;
  accessibilityDescribedBy?: ViewRef | null;
  errorMessage?: string;
  warningMessage?: string;
  invalid?: boolean;
  disabled?: boolean;
  onBlur?: () => void;
}

type FieldRef = ViewRef | { focus(): void; node: ViewRef };
interface ControlHooks {
  fieldRef?: (ref: FieldRef) => void;
  validating?: boolean;
  validateSubmit?: (submit: () => void) => void;
}

let anonymous = 0;

// Keep the original getters live. Only replace the value and event pair owned by this field.
export function bindControl<P extends Bindable>(source: P, empty: unknown, key = "value", event = "onChange"): P & ControlHooks {
  const parent = FormContext();
  const slot = FieldContext();
  const owner = slot && !slot.claimed ? slot : null;
  const item = owner?.props;
  const explicit = item?.name ?? source.name;
  const active = explicit !== undefined || item?.rules || source.rules || item?.required || source.required;
  if (!active && !owner && !parent) return source;
  if (owner) {
    owner.claimed = true;
    cleanup(() => { owner.claimed = false; owner.attach(null); });
  }

  const descriptors: PropertyDescriptorMap = {};
  const define = (key: string, get: () => unknown) => { descriptors[key] = { enumerable: true, get }; };
  if (owner) {
    define("accessibilityLabel", () => source.accessibilityLabel ?? owner.binding.accessibilityLabel);
    define("accessibilityDescribedBy", () => source.accessibilityDescribedBy ?? owner.binding.accessibilityDescribedBy);
    define("invalid", () => source.invalid || owner.binding.invalid);
  }
  if (parent) define("disabled", () => source.disabled || parent.disabled());
  if (!active) return Object.create(source, descriptors) as P;

  const form = parent?.form ?? createForm();
  const i18n = useI18n();
  const name = explicit ?? "__control_" + ++anonymous;
  const read = () => Reflect.get(source, key);
  const defaultKey = "default" + key[0].toUpperCase() + key.slice(1);
  const controlled = !explicit && untracked(read) !== undefined;
  let ref: FieldRef | undefined;
  cleanup(form.registerField(name, {
    anonymous: explicit === undefined,
    initialValue: untracked(() => {
      if (item?.initialValue !== undefined) return item.initialValue;
      const value = read();
      return value !== undefined ? value : Reflect.get(source, defaultKey) ?? empty;
    }),
    i18n,
    get label() { return item?.label ?? source.accessibilityLabel ?? (Reflect.get(source, "label") as string | undefined) ?? explicit ?? i18n.t("form.field"); },
    get required() { return item?.required ?? source.required; },
    get rules() { return [...(item?.rules ?? []), ...(source.rules ?? [])]; },
    get dependencies() { return item?.dependencies ?? source.dependencies; },
    get validateTrigger() { return item?.validateTrigger ?? source.validateTrigger; },
    focus() {
      if (!ref) return;
      const node = "reveal" in ref ? ref : ref.node;
      node.reveal({ vertical: "nearest" });
      ref.focus();
    },
  }));
  if (controlled) effect(() => {
    const current = read();
    untracked(() => {
      if (!Object.is(form.getFieldValue(name), current)) form.setFieldsValue({ [name]: current });
    });
  });
  const error = () => form.getFieldError(name)[0];
  const warning = () => form.getFieldWarning(name)[0];
  if (owner) owner.attach({ error, warning });
  else {
    define("errorMessage", () => source.errorMessage || error());
    define("warningMessage", () => source.warningMessage || warning());
  }
  if (!controlled) define(key, () => form.getFieldValue(name));
  const change = (next: unknown) => {
    if (!controlled) form.change(name, next);
    (Reflect.get(source, event) as ((value: unknown) => void) | undefined)?.(next);
    if (controlled) form.change(name, read());
  };
  const blur = () => {
    form.blur(name);
    source.onBlur?.();
  };
  define(event, () => change);
  define("onBlur", () => blur);
  define("validating", () => form.isFieldValidating(name));
  const capture = (node: FieldRef) => { ref = node; };
  define("fieldRef", () => capture);
  define("validateSubmit", () => (submit: () => void) => {
    void form.validateFields([name]).then(submit, () => {});
  });
  return Object.create(source, descriptors) as P & ControlHooks;
}
