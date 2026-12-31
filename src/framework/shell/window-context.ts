import { cleanup, context, type JSX } from "nsh";
import type { WindowOptions, WindowProps } from "nsh/desktop";
import { PlatformContext, usePlatform } from "../ui/design/context";
import { ServiceBoundary } from "./service-scope";
import { EmbeddedViewport, supportsNativeWindow, useWindowInfo, type WindowInfo } from "../platform/window-info";
import { closeHostWindow } from "../platform/windows";

export interface WindowContextValue {
  /** Physical owner for dialogs opened inside an embedded view. */
  readonly hostId?: string;
  readonly id: string;
  readonly parentId: string | null;
  readonly kind: NonNullable<WindowOptions["kind"]>;
  readonly info: WindowInfo;
}

const windowContext = context<WindowContextValue | null>(null);
interface WindowRegistration {
  registerScope(id: string, parentId: string | null): () => void;
  requestScopeClose(id: string, commit: () => void): Promise<boolean>;
}
export const WindowRegistrationContext = context<WindowRegistration | null>(null);

type WindowEvents = Pick<WindowProps, "closeOnPress" | "onClosePress" | "onOpenChange">;

/** A close press can wait for guards. Forced host teardown still flows through scope cleanup. */
export function useWindowClose(props: WindowEvents & { id: string; beforeClose?: () => boolean | Promise<boolean> }): WindowEvents {
  const host = WindowRegistrationContext();
  let closingFromPress = false;
  let waiting = false;
  let disposed = false;
  cleanup(() => { disposed = true; });
  return {
    get closeOnPress() { return (host || props.beforeClose) && supportsNativeWindow ? false : props.closeOnPress; },
    onClosePress(event) {
      props.onClosePress?.(event);
      if (!supportsNativeWindow || props.closeOnPress === false || waiting || disposed) return;
      const id = props.id;
      const close = () => {
        if (disposed) return;
        closingFromPress = true;
        closeHostWindow(id);
      };
      const request = () => {
        if (disposed) return;
        if (host) void host.requestScopeClose(id, close);
        else if (props.beforeClose) close();
      };
      const decision = props.beforeClose?.() ?? true;
      if (typeof decision === "boolean") {
        if (decision) request();
      } else {
        waiting = true;
        void decision.then(allowed => { if (allowed) request(); }, () => {}).finally(() => { waiting = false; });
      }
    },
    onOpenChange(event) {
      // WindowRef.close() reports "close" even when it completed a user request.
      const pressed = closingFromPress && event.reason === "close";
      closingFromPress = false;
      props.onOpenChange?.(pressed ? { ...event, reason: "closePress" } : event);
    },
  };
}

export function useWindowContext() {
  return windowContext();
}

/** Mount under the native Window so currentWindow() captures the destination. */
export function WindowScope(props: Pick<WindowOptions, "id" | "parent" | "kind"> & { main?: boolean; children?: JSX.Element }) {
  const embedded = EmbeddedViewport();
  const owner = useWindowContext();
  const info = useWindowInfo();
  const platform = usePlatform();
  const host = WindowRegistrationContext();
  const value: WindowContextValue = {
    hostId: embedded ? owner?.hostId : props.id,
    id: props.id,
    parentId: typeof props.parent === "string" ? props.parent : props.parent?.id ?? null,
    kind: props.kind ?? "normal",
    info,
  };
  if (host && !embedded) cleanup(host.registerScope(value.id, value.parentId));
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
