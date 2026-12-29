// Application assembly and owner-bound hooks. Standalone components remain available from maomi-ui.
export {
  createApplication, defineModule, createServiceToken, useService, useServiceScope, useApplication,
  ApplicationProvider, ServiceProvider, type ApplicationModule, type ApplicationOptions, type ApplicationRuntime,
  type ServiceScope, type ServiceToken, type ServiceLifetime, type ServiceRegistration, type ModuleMenu,
} from "./shell/application-modules";
export { CommandScope, defineCommand, useCommands, type CommandScopeProps,
  type CommandDefinition, type CommandAction, type CommandRegistry } from "./commands";
export { useAppLifecycle, useWindowLifecycle, usePageLifecycle, type AppLifecycle,
  type WindowLifecycle, type PageLifecycle, type AppPhase } from "./shell/lifecycle";
export { usePageActive } from "./foundation/page-active";
export { useWindowContext, type WindowContextValue } from "./shell/window-context";
export { defineWindow, createWindowManager, WindowManagerProvider, useWindowManager, UnsupportedWindowError,
  type WindowDefinition, type WindowManager, type WindowManagerProviderProps, type ManagedWindow,
  type ManagedWindowInfo, type ManagedWindowOptions, type WindowResult, type WindowSession } from "./shell/window-manager";
export { createRouter, nestRoutes, RouterView, useRouter, RouterContext, type Router, type RouterOptions,
  type RouterViewProps, type RoutePages, type RouteLayout, type RouteCacheOptions, type RouteLocation,
  type Navigation, type RouteTarget, type RouterSnapshot } from "./router";
export { useRouterHost, useRouterPersistence, type RouterHostOptions } from "./router-host";
export { createAppLink, parseAppLink, useAppLinks, type AppLink, type AppLinkOptions } from "./app-links";
export { PlatformServicesProvider, usePlatformServices, useCapability } from "./shell/platform-services";
export { WindowHost, type WindowHostProps } from "./shell/window-host";
export type { WindowRenderContext, WindowPreviewContext } from "./shell/window-manager";
