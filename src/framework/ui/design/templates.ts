import { computed, type JSX } from "nsh";
import type { ButtonProps, SwitchProps } from "../controls/controls";
import type { DialogProps } from "../composites/composites";
import { createContext } from "../../foundation/scope";

type Template<P> = (props: Readonly<P>, content: () => JSX.Element) => JSX.Element;

/** Templates replace content inside the native control. The host keeps focus, roles and events. */
export interface ComponentTemplates {
  Button?: Template<ButtonProps>;
  Dialog?: Template<DialogProps>;
  Switch?: Template<SwitchProps>;
}

export const TemplateContext = createContext<() => ComponentTemplates>(() => ({}));

export function useTemplate<K extends keyof ComponentTemplates>(name: K) {
  const templates = TemplateContext();
  // Only replace a slot if its renderer changed, never for a material slider update.
  return computed(() => templates()[name]);
}
