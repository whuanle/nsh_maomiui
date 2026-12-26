import { cleanup, effect, platform, resource, shadersAvailable, signal, WebView, type JSX } from "nsh";
import { isAvailable, Tray, type TrayOptions } from "nsh/desktop";

export {
  Canvas, ScreenEffect, ScreenTransition, Shader, ShaderEffect, ShaderTransition,
  shadersAvailable, Video, WebView,
} from "nsh";
export type {
  CanvasProps, CanvasRenderingContext2D, CanvasSize, ShaderProps, ShaderEffectProps,
  ShaderTransitionProps, ScreenEffectProps, ScreenTransitionProps, WebViewProps, WebViewRef,
  VideoProps, VideoRef,
} from "nsh";
export { WindowAdapter, type WindowAdapterProps, type WindowCloseReason } from "./window-adapter";
export { Menu, Tray, Window, currentWindow, titleBar, windowState } from "nsh/desktop";
export type {
  MenuItem, TrayOptions, WindowOptions, WindowProps, WindowRef, WindowState, WindowCloseCause,
} from "nsh/desktop";
export { MenuBar, NavPage, NavStack, createNavStack, Scrollbar, Terminal, TitleBar } from "nsh/base";
export type {
  MenuBarProps, NavPageProps, NavStackProps, NavStackChangeEvent, NavStackState, ScrollbarProps,
  ScrollbarTheme, TerminalProps, TerminalRef, TitleBarProps,
} from "nsh/base";

export type PlatformFeature = "Window" | "TitleBar" | "MenuBar" | "Tray" | "Terminal" | "WebView"
  | "Video" | "Canvas" | "Shader" | "Scrollbar" | "NavStack";

/** Preflight only. Await when the feature can be WebView. A runtime, codec,
 * GPU or desktop shell can still be missing. */
export function canMount(feature: Exclude<PlatformFeature, "WebView">): boolean;
export function canMount(feature: PlatformFeature): boolean | Promise<boolean>;
export function canMount(feature: PlatformFeature): boolean | Promise<boolean> {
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
    case "WebView":
      return WebView.available().catch(() => false);
    case "Video":
    case "Terminal":
    case "Canvas":
    case "Scrollbar":
    case "NavStack":
      return true;
  }
}

export interface PlatformGateProps {
  feature: PlatformFeature;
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
