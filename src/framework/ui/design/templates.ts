import { computed, type JSX } from "nsh";
import type { WindowControl } from "nsh/desktop";
import type { ButtonProps, SwitchProps, SelectProps, TextFieldProps } from "../controls/controls";
import type { ThemeDensity } from "./theme";
import type { DialogProps } from "../composites/composites";
import { createContext } from "../../foundation/scope";

type Template<P> = (props: Readonly<P>, content: () => JSX.Element) => JSX.Element;

/** Templates replace content inside the native control. The host keeps focus, roles and events. */
export interface ComponentTemplates {
  Button?: Template<ButtonProps>;
  Dialog?: Template<DialogProps>;
  Switch?: Template<SwitchProps>;
  /** Track and thumb share one coordinate space. The native switch owns state and motion. */
  SwitchLayout?: (props: Readonly<Pick<SwitchProps, "size">>, density: ThemeDensity) => {
    width: number; height: number; thumbWidth: number; inset: number;
  };
  /** Decorations never replace the host that owns editing, popup state and focus. */
  SelectArrow?: Template<Pick<SelectProps, "size" | "arrowClass" | "disabled" | "open">>;
  /** Default trailing action for an editable popup. Explicit suffix content takes priority. */
  ComboboxDisclosure?: (props: {
    open: boolean; disabled: boolean; toggle: () => void; label: string; testID?: string;
  }) => JSX.Element;
  SearchIcon?: (props: Readonly<Pick<TextFieldProps, "size" | "disabled">>) => JSX.Element;
  /** Arrange window actions and decorate their content without replacing the native hit regions. */
  WindowControls?: Template<{
    button: (control: WindowControl, icon?: (hovered: () => boolean) => JSX.Element) => JSX.Element;
  }>;
}

export const TemplateContext = createContext<() => ComponentTemplates>(() => ({}));

export function useTemplate<K extends keyof ComponentTemplates>(name: K) {
  const templates = TemplateContext();
  // Only replace a slot if its renderer changed, never for a material slider update.
  return computed(() => templates()[name]);
}
