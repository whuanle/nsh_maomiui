import { cleanup, context, type JSX } from "nsh";
import type { WindowOptions } from "nsh/desktop";
import { PlatformContext, usePlatform } from "../ui/design/context";
import { ServiceBoundary } from "./service-scope";
import { useWindowInfo, type WindowInfo } from "../platform/window-info";

export interface WindowContextValue {
  readonly id: string;
  readonly parentId: string | null;
  readonly kind: NonNullable<WindowOptions["kind"]>;
  readonly info: WindowInfo;
}

const windowContext = context<WindowContextValue | null>(null);
export const WindowRegistrationContext = context<((id: string) => () => void) | null>(null);

export function useWindowContext() {
  return windowContext();
}

/** Mount under the native Window so currentWindow() captures the destination. */
export function WindowScope(props: Pick<WindowOptions, "id" | "parent" | "kind"> & { main?: boolean; children?: JSX.Element }) {
  const info = useWindowInfo();
  const platform = usePlatform();
  const register = WindowRegistrationContext();
  const value: WindowContextValue = {
    id: props.id,
    parentId: typeof props.parent === "string" ? props.parent : props.parent?.id ?? null,
    kind: props.kind ?? "normal",
    info,
  };
  if (register) cleanup(register(value.id));
  return windowContext.Provider({
    value,
    get children() {
      return PlatformContext.Provider({
        value: {
          get os() { return platform.os; },
          get capabilities() { return platform.capabilities; },
          get scaleFactor() { return info.scaleFactor; },
          get safeArea() { return info.safeArea; },
        },
        get children() {
          return ServiceBoundary({ scope: "window", main: props.main, get children() { return props.children; } });
        },
      });
    },
  });
}
