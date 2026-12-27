import { effect, lifecycle, untracked, type JSX } from "nsh";
import { useProviderStyles } from "../ui/design/component-styles";
import { createContext } from "../foundation/scope";
import { styledChildren, type TailwindProps } from "../ui/design/tailwind";
import { useWindowContext } from "./window-context";

import type { Diagnostics } from "../runtime/diagnostics";
export * from "../runtime/diagnostics";

const inactive: Diagnostics = {
  events: () => [], clear() {}, record() {}, forWindow: () => inactive,
  async measure(_name, action) { return action(); },
};
const DiagnosticsContext = createContext<Diagnostics>(inactive);

export interface DiagnosticsProviderProps extends TailwindProps {
  value: Diagnostics;
  children?: JSX.Element;
}

/** Attach once at the application root. The binding crosses managed window bridges. */
export function DiagnosticsProvider(source: DiagnosticsProviderProps) {
  const props = useProviderStyles("DiagnosticsProvider", source);
  const diagnostics = props.value;
  effect(() => {
    const phase = lifecycle();
    untracked(() => diagnostics.record("app." + phase));
  });
  return DiagnosticsContext.Provider({ value: diagnostics, get children() { return styledChildren(props); } });
}

export function useDiagnostics() {
  const diagnostics = DiagnosticsContext();
  const window = useWindowContext();
  return window ? diagnostics.forWindow(window.id) : diagnostics;
}
