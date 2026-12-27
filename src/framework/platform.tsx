import { useProviderStyles, withComponentStyles } from "./component-styles";
import {
  MenuBar as NativeMenuBar,
  NavPage as NativeNavPage,
  NavStack as NativeNavStack,
  Scrollbar as NativeScrollbar,
  TitleBar as NativeTitleBar,
} from "nsh/base";
import { StyledContent, type TailwindProps } from "./tailwind";
import { Canvas as NativeCanvas, cleanup, effect, platform, resource, signal, type JSX } from "nsh";
import { isAvailable, Tray, type TrayOptions } from "nsh/desktop";

export { useDesktopNotifications } from "./desktop-notifications";
export {
  createPlatformServices, platformServices, PlatformServicesProvider, usePlatformServices, useCapability, type PlatformServices,
  type PlatformAdapters, type CapabilityName, type CapabilityStatus, type Capability, type PlatformResult,
} from "./platform-services";
export {
  defineWindow, createWindowManager, WindowManagerProvider, useWindowManager,
  type WindowManager, type WindowDefinition, type ManagedWindow, type ManagedWindowInfo,
  type ManagedWindowOptions, type WindowResult, type WindowSession, type WindowManagerProviderProps,
} from "./window-manager";
export type { DesktopNotification, DesktopNotifications, DesktopPreferences, DesktopResult } from "./desktop-notifications";

export const Canvas = withComponentStyles("Canvas", NativeCanvas);
export const MenuBar = withComponentStyles("MenuBar", NativeMenuBar,
  "titleClass", "popupClass", "itemClass", "shortcutClass", "checkClass", "separatorClass");
export const NavPage = withComponentStyles("NavPage", NativeNavPage, "headerClass");
export const NavStack = withComponentStyles("NavStack", NativeNavStack);
export const Scrollbar = withComponentStyles("Scrollbar", NativeScrollbar, "thumbClass");
export const TitleBar = withComponentStyles("TitleBar", NativeTitleBar);

export type { CanvasProps, CanvasRenderingContext2D, CanvasSize } from "nsh";
export { WindowAdapter, useWindowOpener, type WindowAdapterProps, type WindowCloseReason } from "./window-adapter";
export { CustomWindow, WindowTitleBar, type CustomWindowProps, type WindowTitleBarProps } from "./custom-window";
export { Menu, Tray, Window, currentWindow, titleBar, windowState } from "nsh/desktop";
export type {
  MenuItem, TrayOptions, WindowOptions, WindowProps, WindowRef, WindowState, WindowCloseCause,
} from "nsh/desktop";
export { createNavStack } from "nsh/base";
export type {
  MenuBarProps, NavPageProps, NavStackProps, NavStackChangeEvent, NavStackState, ScrollbarProps,
  ScrollbarTheme, TitleBarProps,
} from "nsh/base";

export type PlatformFeature = "Window" | "TitleBar" | "MenuBar" | "Tray"
  | "Canvas" | "Scrollbar" | "NavStack";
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
    case "Canvas":
    case "Scrollbar":
    case "NavStack":
      return true;
    default:
      return false;
  }
}

export interface PlatformGateProps extends TailwindProps {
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

export function PlatformGate(source: PlatformGateProps) {
  const props = useProviderStyles("PlatformGate", source);
  const content = () => {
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
  return <StyledContent source={props}>{content}</StyledContent>;
}

/** Call once in the app owner. NSH has one tray icon per application. */
export function useTray(options: () => TrayOptions | null): boolean {
  if (canMount("Tray") !== true) return false;
  effect(() => Tray.set(options()));
  cleanup(() => Tray.set(null));
  return true;
}
