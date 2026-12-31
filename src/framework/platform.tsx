export { useDesktopNotifications } from "./desktop-notifications";
export type { SystemErrorOptions, SystemConfirmOptions } from "./platform/system-dialog";
export {
  createPlatformServices, platformServices, PlatformServicesProvider, usePlatformServices, useCapability, type PlatformServices,
  type PlatformAdapters, type CapabilityName, type CapabilityStatus, type Capability, type PlatformResult,
} from "./platform-services";
export {
  defineWindow, createWindowManager, WindowManagerProvider, useWindowManager, UnsupportedWindowError,
  type WindowManager, type WindowDefinition, type ManagedWindow, type ManagedWindowInfo,
  type ManagedWindowOptions, type WindowResult, type WindowSession, type WindowManagerProviderProps,
} from "./shell/window-manager";
export type { DesktopNotification, DesktopNotifications, DesktopPreferences, DesktopResult } from "./desktop-notifications";

export { Canvas, MenuBar, NavPage, NavStack, Scrollbar, TitleBar } from "./ui/native-views";
export { canMount, useTray, type PlatformFeature, type PlatformProbe } from "./platform/features";
export { PlatformGate, type PlatformGateProps } from "./shell/platform-gate";
export type { CanvasProps, CanvasRenderingContext2D, CanvasSize } from "nsh";
export { WindowAdapter, useWindowOpener, type WindowAdapterProps, type WindowCloseReason } from "./shell/window-adapter";
export { CustomWindow, WindowTitleBar, type CustomWindowProps, type WindowTitleBarProps } from "./shell/custom-window";
export { Menu, Tray, Window, currentWindow, titleBar, windowState } from "nsh/desktop";
export type {
  MenuItem, TrayOptions, WindowOptions, WindowProps, WindowRef, WindowState, WindowCloseCause,
} from "nsh/desktop";
export { createNavStack } from "nsh/base";
export type {
  MenuBarProps, NavPageProps, NavStackProps, NavStackChangeEvent, NavStackState, ScrollbarProps,
  ScrollbarTheme, TitleBarProps,
} from "nsh/base";
export { WindowHost, type WindowHostProps } from "./shell/window-host";
export type { WindowRenderContext, WindowPreviewContext } from "./shell/window-manager";
export {
  FloatingWindow, FloatingHandle, type FloatingWindowProps, type FloatingHandleProps,
} from "./shell/floating-window";
export {
  placeFloatingWindow, type FloatingAnchor, type FloatingDisplay, type FloatingPlacementOptions,
} from "./shell/floating-placement";
