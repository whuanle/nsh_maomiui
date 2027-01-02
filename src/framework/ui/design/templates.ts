import { computed, type JSX } from "nsh";
import type { WindowControl } from "nsh/desktop";
import type { SelectEntry } from "nsh/base";
import type { ButtonProps, SwitchProps, SelectProps, TextFieldProps } from "../controls/controls";
import type { ThemeDensity } from "./theme";
import type { DialogProps } from "../composites/composites";
import { createContext } from "../../foundation/scope";

type Template<P> = (props: Readonly<P>, content: () => JSX.Element) => JSX.Element;

/** Templates replace content inside the native control. The host keeps focus, roles and events. */
export interface ComponentTemplates {
  Button?: Template<ButtonProps>;
  Dialog?: Template<DialogProps>;
  /** Style the built-in actions while retaining their labels, disabled state and close reasons. */
  DialogAction?: (action: "confirm" | "cancel") => Pick<ButtonProps, "variant" | "color">;
  Switch?: Template<SwitchProps>;
  /** Track and thumb share one coordinate space. The native switch owns state and motion. */
  SwitchLayout?: (props: Readonly<Pick<SwitchProps, "size" | "checked">>, density: ThemeDensity) => {
    width: number; height: number; thumbWidth: number; inset: number; borderWidth?: number;
  };
  /** Decorations never replace the host that owns editing, popup state and focus. */
  SelectArrow?: Template<Pick<SelectProps, "size" | "arrowClass" | "disabled" | "open">>;
  /** Desktop popups can cover the selected row or align to the edge of the field. */
  SelectPopup?: { cover: boolean; offset?: number };
  /** A popup row keeps the native option role, highlighting and keyboard handling. */
  OptionContent?: (item: SelectEntry) => JSX.Element;
  /** Default trailing action for an editable popup. Explicit suffix content takes priority. */
  ComboboxDisclosure?: (props: {
    open: boolean; disabled: boolean; toggle: () => void; label: string; testID?: string;
  }) => JSX.Element;
  SearchIcon?: (props: Readonly<Pick<TextFieldProps, "size" | "disabled">>) => JSX.Element;
  /** An inline label can respond to editing without replacing the input or its accessible name. */
  FloatingLabel?: (props: Readonly<TextFieldProps>, state: {
    focused: boolean; populated: boolean; density: ThemeDensity;
  }) => JSX.Element;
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
