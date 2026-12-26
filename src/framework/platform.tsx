import { cleanup, effect, platform, resource, shadersAvailable, signal, type JSX } from "nsh";
import { isAvailable, Tray, type TrayOptions } from "nsh/desktop";

export { useDesktopNotifications } from "./desktop-notifications";
export type { DesktopNotification, DesktopNotifications, DesktopPreferences, DesktopResult } from "./desktop-notifications";

export {
  Canvas, ScreenEffect, ScreenTransition, Shader, ShaderEffect, ShaderTransition,
  shadersAvailable, Video,
} from "nsh";
export type {
  CanvasProps, CanvasRenderingContext2D, CanvasSize, ShaderProps, ShaderEffectProps,
  ShaderTransitionProps, ScreenEffectProps, ScreenTransitionProps,
  VideoProps, VideoRef,
} from "nsh";
export { WindowAdapter, type WindowAdapterProps, type WindowCloseReason } from "./window-adapter";
export { CustomWindow, WindowTitleBar, type CustomWindowProps, type WindowTitleBarProps } from "./custom-window";
export { Menu, Tray, Window, currentWindow, titleBar, windowState } from "nsh/desktop";
export type {
  MenuItem, TrayOptions, WindowOptions, WindowProps, WindowRef, WindowState, WindowCloseCause,
} from "nsh/desktop";
export { MenuBar, NavPage, NavStack, createNavStack, Scrollbar, TitleBar } from "nsh/base";
export type {
  MenuBarProps, NavPageProps, NavStackProps, NavStackChangeEvent, NavStackState, ScrollbarProps,
  ScrollbarTheme, TitleBarProps,
} from "nsh/base";

export type PlatformFeature = "Window" | "TitleBar" | "MenuBar" | "Tray"
  | "Video" | "Canvas" | "Shader" | "Scrollbar" | "NavStack";
export type PlatformProbe = () => boolean | Promise<boolean>;

/** Preflight only. Custom probes check their own platform requirements.
 * Await the result when the probe may be asynchronous. */
export function canMount(feature: PlatformFeature | (() => boolean)): boolean;
export function canMount(feature: PlatformFeature | PlatformProbe): boolean | Promise<boolean>;
export function canMount(feature: PlatformFeature | PlatformProbe): boolean | Promise<boolean> {
  if (typeof feature === "function") {
    try {
      const result = feature();
      return typeof result === "boolean" ? result : result.catch(() => false);
    } catch {
      return false;
    }
  }
  if (platform.idiom === "terminal" || platform.name !== platform.os) return false;
  switch (feature) {
    case "Window":
    case "TitleBar":
    case "Tray":
      return isAvailable;
    case "MenuBar":
      return isAvailable && (platform.os === "windows" || platform.os === "linux");
    case "Shader":
      return shadersAvailable();
    case "Video":
    case "Canvas":
    case "Scrollbar":
    case "NavStack":
      return true;
    default:
      return false;
  }
}

export interface PlatformGateProps {
  feature: PlatformFeature | PlatformProbe;
  /** Disable for a policy restriction or an optional backend omitted by this build. */
  enabled?: boolean;
  /** Replacing the resource or retrying after failure starts a new probe and owner. */
  resourceKey?: string | number;
  pending?: JSX.Element;
  fallback: JSX.Element;
  /** Lazily mount the resource. Pass fail to the native onError handler. */
  render: (fail: () => void) => JSX.Element;
}

export function PlatformGate(props: PlatformGateProps) {
  return () => {
    if (props.enabled === false) return props.fallback;
    void props.resourceKey;
    const check = canMount(props.feature);
    if (check === false) return props.fallback;
    // This scope owns exactly one probe and resource. A late error from an old
    // source must not close the resource mounted by the next scope.
    const ready = check === true ? undefined : resource(() => check);
    const failed = signal(false);
    return () => {
      if (ready?.loading()) return props.pending ?? null;
      if (failed() || (ready && !ready())) return props.fallback;
      let active = true;
      cleanup(() => { active = false; });
      return props.render(() => { if (active) failed.set(true); });
    };
  };
}

/** Call once in the app owner. NSH has one tray icon per application. */
export function useTray(options: () => TrayOptions | null): boolean {
  if (canMount("Tray") !== true) return false;
  effect(() => Tray.set(options()));
  cleanup(() => Tray.set(null));
  return true;
}
