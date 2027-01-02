import { GlassWorkspace } from "../cases/glass-studio";
import { dataTableReport } from "../bench/data-table/windows-results";
import { signal } from "nsh";
import manifest from "../nsh.json";
import { useAppLifecycle, useRouterHost, createPlatformEnvironment, PlatformProvider, createThemeEnvironment, type ThemePreset } from "maomi-ui";
import { Window, WindowManagerProvider, useDesktopNotifications, usePlatformServices } from "maomi-ui/platform";
import { applicationMessages } from "./workbench/application/ApplicationI18n";
import {
  ApplicationProvider, createApplication, createServiceToken, defineModule, useService, type ApplicationRuntime,
} from "maomi-ui/app";
import { applicationPaths } from "./workbench/domain/Shell";
import { AppShell } from "./workbench/application/AppShell";
import { GalleryTheme } from "./workbench/application/GalleryTheme";
import { createAppStore } from "./workbench/stores/appStore";
import { createOrdersStore, createMemoryOrdersRepository, type OrdersRepository } from "./workbench/stores/ordersStore";
import { createSettingsStore, type SettingsStorage } from "./workbench/stores/settingsStore";
import { createAnalyticsStore } from "./workbench/stores/analyticsStore";
import { OverviewPage } from "./workbench/pages/Overview";
import { PerformancePage, type PerformanceReport } from "./workbench/pages/Performance";
import { createOverviewStore } from "./workbench/stores/overviewStore";
import { OrdersPage } from "./workbench/pages/Orders";
import { AnalyticsPage } from "./workbench/pages/Analytics";
import { SettingsPage } from "./workbench/pages/Settings";
import { ShowcasePage } from "./workbench/pages/Showcase";
import { demoOrders } from "./workbench/application/demoOrders";

const Orders = createServiceToken<ReturnType<typeof createOrdersStore>>("workbench.orders");
const Settings = createServiceToken<ReturnType<typeof createSettingsStore>>("workbench.settings");

export function App(props: {
  standalone?: boolean;
  gallery?: boolean;
  galleryPreset?: ThemePreset;
  settingsStorage?: SettingsStorage;
  ordersRepository?: OrdersRepository;
  performanceReport?: PerformanceReport | null;
} = {}) {
  const storage = props.settingsStorage ?? usePlatformServices().storage.adapter;
  const report = () => props.performanceReport === undefined ? dataTableReport : props.performanceReport;
  let guard: (() => Promise<boolean>) | undefined;
  const pendingLeave = signal<(() => boolean) | null>(null);
  const overviewStore = createOverviewStore(props.ordersRepository ? [] : demoOrders);
  const analyticsStore = createAnalyticsStore(overviewStore.days);
  const { orders, settings, ...workspace } = applicationPaths;
  const app: ApplicationRuntime = createApplication({
    initial: props.gallery ? workspace.showcase : workspace.overview,
    theme: props.gallery ? undefined : createThemeEnvironment(() => appStore.environment()),
    beforeEach({ from, retry }) {
      if (from.name === "showcase" && guard) return guard();
      if (from.name !== "settings") return true;
      if (settingsStore.status() === "submitting") return false;
      if (!settingsStore.dirty()) return true;
      if (!pendingLeave()) pendingLeave.set(retry);
      return false;
    },
    modules: [
      defineModule({
        name: "workspace",
        routes: workspace,
        locales: applicationMessages,
        pages: {
          overview: () => <OverviewPage store={overviewStore} />,
          analytics: () => <AnalyticsPage store={analyticsStore} />,
          performance: () => <PerformancePage report={report()} />,
          showcase: () => <ShowcasePage gallery={props.gallery} store={appStore} onGuard={next => { guard = next; }} />,
        },
      }),
      defineModule({
        name: "orders",
        routes: { orders },
        services: [Orders.provide(() =>
          createOrdersStore(props.ordersRepository ?? createMemoryOrdersRepository(demoOrders)))],
        pages: { orders: () => <OrdersPage store={useService(Orders)} desktop={desktop} /> },
      }),
      defineModule({
        name: "settings",
        routes: { settings },
        services: [Settings.provide(() => createSettingsStore(
          { locale: "zh-CN", density: "standard", notifications: true },
          storage, appStore.applyPreferences,
        ))],
        pages: {
          settings: () => <SettingsPage store={settingsStore} desktop={desktop}
            leaving={!!pendingLeave()} onLeave={finishLeave} />,
        },
      }),
    ],
  });
  const appStore = createAppStore(app);
  // Preferences also drive notifications and theme before the first settings visit.
  const settingsStore = app.services.get(Settings);
  if (props.standalone) {
    useAppLifecycle({ onBeforeExit: () => guard?.() ?? true });
    useRouterHost(appStore.router, { schemes: manifest.schemes, focusWindow: "main" });
  }
  const finishLeave = (discard: boolean) => {
    const retry = pendingLeave();
    pendingLeave.set(null);
    if (discard) retry?.();
  };
  const desktop = useDesktopNotifications({
    target: () => Window.get("main"),
    preferences: () => {
      const settings = settingsStore.saved();
      return {
        enabled: settingsStore.ready() && settings.notifications,
        doNotDisturb: settings.quiet === "always",
        quietHours: settings.quiet === "night" ? { start: 22 * 60, end: 8 * 60 } : undefined,
        silent: settings.silent,
        attention: settings.attention,
        duration: settings.notificationDuration,
        privateTitle: settings.hidePreview ? app.i18n.t("notifications.private") : undefined,
      };
    },
    onPress: id => {
      if (id !== "workbench.test" && id !== "workbench.orders") return;
      Window.get("main")?.focus();
      const route = id === "workbench.test" ? "settings" : "orders";
      appStore.navigate(route);
      void desktop.close(id);
    },
  });

  const application = () => (
    <ApplicationProvider app={app}>
      <PlatformProvider value={createPlatformEnvironment()}>
        <GlassWorkspace>
          <WindowManagerProvider>
            <AppShell gallery={props.gallery} canLeave={() => guard?.() ?? true} standalone={props.standalone} store={appStore} pages={app.pages} />
          </WindowManagerProvider>
        </GlassWorkspace>
      </PlatformProvider>
    </ApplicationProvider>
  );
  return props.gallery ? <GalleryTheme store={appStore} preview={props.galleryPreset}>{application()}</GalleryTheme> : application();
}
