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

export { Canvas, MenuBar, NavPage, NavStack, Scrollbar, TitleBar } from "./native-views";
export { canMount, useTray, type PlatformFeature, type PlatformProbe } from "./platform/features";
export { PlatformGate, type PlatformGateProps } from "./shell/platform-gate";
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
