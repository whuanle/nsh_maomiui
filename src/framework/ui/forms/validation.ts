import { batch, signal, untracked } from "nsh";
import { createI18n, type FrameworkMessageKey, type I18n } from "../design/i18n";

export type FormValues = Record<string, unknown>;
export type ValidateTrigger = "onChange" | "onBlur" | "onSubmit";
export type ValidationResult = void | boolean | string;
export interface FormRule {
  required?: boolean;
  type?: "string" | "number" | "integer" | "boolean" | "array" | "email" | "url";
  min?: number;
  max?: number;
  len?: number;
  pattern?: RegExp;
  enum?: readonly unknown[];
  validator?: (value: unknown, values: Readonly<FormValues>, signal: AbortSignal) => ValidationResult | Promise<ValidationResult>;
  message?: string;
  warningOnly?: boolean;
}

export interface ValidationProps {
  name?: string;
  required?: boolean;
  rules?: readonly FormRule[];
  dependencies?: readonly string[];
  validateTrigger?: ValidateTrigger | readonly ValidateTrigger[];
}

export interface FieldOptions extends ValidationProps {
  label?: string;
  initialValue?: unknown;
  i18n?: I18n;
  focus?: () => void;
  anonymous?: boolean;
}

export interface FormFailure {
  values: FormValues;
  errorFields: { name: string; errors: string[] }[];
  outOfDate: boolean;
}

export interface FormOptions {
  initialValues?: FormValues;
  validateTrigger?: ValidationProps["validateTrigger"];
  validate?: () => boolean | Promise<boolean>;
  disabled?: boolean;
  onSubmit?: () => void | Promise<void>;
  onInvalid?: () => void;
  onFinish?: (values: FormValues) => void | Promise<void>;
  onFinishFailed?: (failure: FormFailure) => void;
  onValuesChange?: (changed: FormValues, all: FormValues) => void;
  scrollToFirstError?: boolean;
}

const fallback = createI18n({ locale: "zh-CN" });
function matches(type: FormRule["type"], value: unknown) {
  switch (type) {
    case "array": return Array.isArray(value);
    case "integer": return Number.isInteger(value);
    case "number": return Number.isFinite(value);
    case "email": return typeof value === "string" && /^[^\s@.]+(?:\.[^\s@.]+)*@[^\s@.]+(?:\.[^\s@.]+)+$/.test(value);
    case "url": return typeof value === "string" && /^https?:\/\/\S+$/i.test(value) && URL.canParse(value);
    default: return typeof value === type;
  }
}

// Literal messages belong to the caller. Only framework failures follow locale changes.
type FormMessageKey = Extract<FrameworkMessageKey, `form.${string}`>;
type FormMessage = string | { key: FormMessageKey; limit?: number };

async function checkRule(rule: FormRule, value: unknown, values: FormValues, signal: AbortSignal) {
  const fail = (key: FormMessageKey = "form.invalid", limit?: number): FormMessage =>
    rule.message || { key, limit };
  const empty = value == null || (typeof value === "string" && !value.trim()) || (Array.isArray(value) && !value.length);
  if (rule.required && empty) return fail("form.required");
  if (!empty) {
    if (rule.type && !matches(rule.type, value)) {
      return fail(rule.type === "email" ? "form.email" : rule.type === "url" ? "form.url" : "form.invalid");
    }
    const size = typeof value === "string" ? Array.from(value).length : Array.isArray(value) ? value.length : value;
    const numeric = typeof value === "number";
    if (rule.len !== undefined && size !== rule.len) return fail(numeric ? "form.equal" : "form.length", rule.len);
    if (rule.min !== undefined && !(typeof size === "number" && size >= rule.min)) return fail(numeric ? "form.min" : "form.short", rule.min);
    if (rule.max !== undefined && !(typeof size === "number" && size <= rule.max)) return fail(numeric ? "form.max" : "form.long", rule.max);
    if (rule.pattern && (typeof value !== "string" || !new RegExp(rule.pattern).test(value))) return fail();
    if (rule.enum && !rule.enum.includes(value)) return fail();
  }
  if (rule.validator) {
    try {
      const result = await rule.validator(value, values, signal);
      if (result === false) return fail();
      if (typeof result === "string" && result) return rule.message || result;
    } catch (error) {
      return rule.message || (error instanceof Error ? error.message : typeof error === "string" ? error : "") || fail();
    }
  }
}

function createField(name: string, options: FieldOptions) {
  const errors = signal<FormMessage[]>([]);
  const warnings = signal<FormMessage[]>([]);
  function translate(message: FormMessage) {
    if (typeof message === "string") return message;
    return (options.i18n ?? fallback).t(message.key, { label: options.label || name, limit: message.limit });
  }
  const validating = signal(false);
  const touched = signal(false);
  let version = 0;
  let request: AbortController | undefined;
  function clear() {
    version++;
    request?.abort();
    request = undefined;
    validating.set(false);
    errors.set([]);
    warnings.set([]);
  }
  async function validate(value: unknown, values: FormValues) {
    const current = ++version;
    request?.abort();
    const controller = new AbortController();
    request = controller;
    const stopped = new Promise<void>(resolve => {
      controller.signal.addEventListener("abort", () => resolve(), { once: true });
    });
    validating.set(true);
    touched.set(true);
    const rules = options.rules ?? [];
    const required = options.required && !rules.some(rule => rule.required && !rule.warningOnly);
    const alerts: FormMessage[] = [];
    const failures: FormMessage[] = [];
    try {
      for (const rule of required ? [{ required: true }, ...rules] : rules) {
        const message = await Promise.race([
          checkRule(rule, value, values, controller.signal),
          stopped,
        ]);
        if (version !== current) return false;
        if (!message) continue;
        if (rule.warningOnly) alerts.push(message);
        else {
          failures.push(message);
          break;
        }
      }
      errors.set(failures);
      warnings.set(alerts);
      return true;
    } finally {
      if (current === version) {
        request = undefined;
        validating.set(false);
      }
    }
  }
  return { options, errors: () => errors().map(translate), warnings: () => warnings().map(translate),
    validating, touched, clear, validate, version: () => version };
}

export function createForm(initialValues: FormValues = {}) {
  let options: FormOptions = {};
  const fields = new Map<string, ReturnType<typeof createField>>();
  const defaults = new Map(Object.entries(initialValues));
  const values = signal<FormValues>({ ...initialValues });
  const submitting = signal(false);
  let revision = 0;
  const getFieldValue = (name: string) => Object.hasOwn(values(), name) ? values()[name] : undefined;
  const getFieldsValue = () => {
    const snapshot = { ...values() };
    for (const [name, field] of fields) if (field.options.anonymous) delete snapshot[name];
    return snapshot;
  };
  const getFieldError = (name: string) => fields.get(name)?.errors() ?? [];
  const getFieldWarning = (name: string) => fields.get(name)?.warnings() ?? [];
  const isFieldValidating = (name: string) => fields.get(name)?.validating() ?? false;
  const focusField = (name: string) => fields.get(name)?.options.focus?.();
  const disabled = () => submitting() || !!options.disabled;

  function connect(props: FormOptions) {
    options = props;
    const initial = props.initialValues ?? {};
    for (const [key, value] of Object.entries(initial)) if (!defaults.has(key)) defaults.set(key, value);
    values.set({ ...initial, ...untracked(values) });
    return () => {
      revision++;
      options = {};
    };
  }

  function registerField(name: string, config: FieldOptions = {}) {
    if (!name.trim() || fields.has(name)) throw new Error("Invalid or duplicate form field: " + name);
    const field = createField(name, config);
    fields.set(name, field);
    revision++;
    if (!defaults.has(name)) defaults.set(name, config.initialValue);
    if (!Object.hasOwn(untracked(values), name)) values.set({ ...untracked(values), [name]: defaults.get(name) });
    return () => {
      if (fields.get(name) !== field) return;
      fields.delete(name);
      if (config.anonymous) defaults.delete(name);
      field.clear();
      revision++;
      const next = { ...untracked(values) };
      delete next[name];
      values.set(next);
    };
  }

  function trigger(name: string, event: ValidateTrigger) {
    const field = fields.get(name);
    if (!field) return;
    const when = field.options.validateTrigger ?? options.validateTrigger ?? "onChange";
    if (when === event || (Array.isArray(when) && when.includes(event))) void field.validate(getFieldValue(name), getFieldsValue());
  }

  function write(patch: FormValues, user: boolean, reset = false) {
    revision++;
    batch(() => {
      values.set({ ...values(), ...patch });
      for (const [name, field] of fields) {
        if (Object.hasOwn(patch, name)) {
          field.clear();
          if (reset || user) field.touched.set(user);
          if (user) trigger(name, "onChange");
        } else if (field.options.dependencies?.some(key => Object.hasOwn(patch, key))) {
          field.clear();
          if (field.touched()) void field.validate(getFieldValue(name), getFieldsValue());
        }
      }
    });
  }
  const setFieldsValue = (patch: FormValues) => write(patch, false);
  function change(name: string, value: unknown) {
    const patch = { [name]: value };
    write(patch, true);
    if (!fields.get(name)?.options.anonymous) options.onValuesChange?.(patch, getFieldsValue());
  }
  const blur = (name: string) => { if (!submitting()) trigger(name, "onBlur"); };
  function clearValidate(names: readonly string[] = [...fields.keys()]) {
    for (const name of names) fields.get(name)?.clear();
  }
  function resetFields(names: readonly string[] = Object.keys(values())) {
    write(Object.fromEntries(names.map(name => [name, defaults.get(name)])), false, true);
  }

  async function validateFields(names?: readonly string[]) {
    const start = revision;
    const snapshot = getFieldsValue();
    const selected = names ? [...new Set(names)] : [...fields.keys()];
    const checks = selected.map(name => {
      const field = fields.get(name);
      const pending = field?.validate(getFieldValue(name), snapshot);
      return { field, pending, version: field?.version() };
    });
    const results = await Promise.all(checks.map(check => check.pending));
    const outOfDate = start !== revision || results.includes(false) || checks.some(check => check.field?.version() !== check.version);
    const errorFields = selected.map(name => ({ name, errors: getFieldError(name) })).filter(field => field.errors.length);
    if (outOfDate || errorFields.length) throw { values: snapshot, errorFields, outOfDate } satisfies FormFailure;
    return names ? Object.fromEntries(selected.map(key => [key, snapshot[key]])) : snapshot;
  }

  async function submit() {
    if (disabled()) return;
    submitting.set(true);
    const start = revision;
    try {
      const valid = options.validate?.() ?? true;
      const passed = typeof valid === "boolean" ? valid : await valid;
      if (start !== revision || options.disabled) return;
      let result: FormValues;
      try {
        result = await validateFields();
      } catch (error) {
        const failure = error as FormFailure;
        if (!failure?.errorFields) throw error;
        if (failure.outOfDate || start !== revision) return;
        if (options.scrollToFirstError !== false) focusField(failure.errorFields[0].name);
        options.onInvalid?.();
        options.onFinishFailed?.(failure);
        return;
      }
      if (start !== revision || options.disabled) return;
      if (!passed) {
        options.onInvalid?.();
        options.onFinishFailed?.({ values: result, errorFields: [], outOfDate: false });
        return;
      }
      if (options.onFinish) await options.onFinish(result);
      else await options.onSubmit?.();
    } finally {
      submitting.set(false);
    }
  }
  return { connect, registerField, submitting, disabled, change, blur, submit, validateFields,
    getFieldsValue, getFieldValue, getFieldError, getFieldWarning, isFieldValidating,
    setFieldsValue, resetFields, clearValidate, focusField };
}

export type FormInstance = ReturnType<typeof createForm>;
