import { dataTableReport } from "../bench/data-table/windows-results";
import { signal } from "nsh";
import manifest from "../nsh.json";
import { useRouterHost } from "./framework/router-host";
import { Window, WindowManagerProvider, useDesktopNotifications } from "./framework/platform";
import { createPlatformEnvironment, PlatformProvider } from "./framework/context";
import { createThemeEnvironment } from "./framework/theme";
import { applicationMessages } from "./application/ApplicationI18n";
import {
  ApplicationProvider, createApplication, createServiceToken, defineModule, useService, type ApplicationRuntime,
} from "./framework/application-modules";
import { applicationPaths } from "./domain/Shell";
import { AppShell } from "./application/AppShell";
import { createAppStore } from "./stores/appStore";
import { createOrdersStore, createMemoryOrdersRepository, type OrdersRepository } from "./stores/ordersStore";
import { createSettingsStore, type SettingsStorage } from "./stores/settingsStore";
import { createAnalyticsStore } from "./stores/analyticsStore";
import { OverviewPage } from "./pages/Overview";
import { PerformancePage, type PerformanceReport } from "./pages/Performance";
import { createOverviewStore } from "./stores/overviewStore";
import { OrdersPage } from "./pages/Orders";
import { AnalyticsPage } from "./pages/Analytics";
import { SettingsPage } from "./pages/Settings";
import { ShowcasePage } from "./pages/Showcase";
import { demoOrders } from "./application/demoOrders";

const Orders = createServiceToken<ReturnType<typeof createOrdersStore>>("workbench.orders");
const Settings = createServiceToken<ReturnType<typeof createSettingsStore>>("workbench.settings");

export function App(props: {
  standalone?: boolean;
  settingsStorage?: SettingsStorage;
  ordersRepository?: OrdersRepository;
  performanceReport?: PerformanceReport | null;
} = {}) {
  const report = () => props.performanceReport === undefined ? dataTableReport : props.performanceReport;
  const pendingLeave = signal<(() => boolean) | null>(null);
  const overviewStore = createOverviewStore(props.ordersRepository ? [] : demoOrders);
  const analyticsStore = createAnalyticsStore(overviewStore.days);
  const { orders, settings, ...workspace } = applicationPaths;
  const app: ApplicationRuntime = createApplication({
    initial: workspace.overview,
    theme: createThemeEnvironment(() => appStore.environment()),
    beforeEach({ from, retry }) {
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
          showcase: () => <ShowcasePage store={appStore} />,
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
          props.settingsStorage, appStore.applyPreferences,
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

  return (
    <ApplicationProvider app={app}>
      <PlatformProvider value={createPlatformEnvironment()}>
        <WindowManagerProvider>
          <AppShell standalone={props.standalone} store={appStore} pages={app.pages} />
        </WindowManagerProvider>
      </PlatformProvider>
    </ApplicationProvider>
  );
}
