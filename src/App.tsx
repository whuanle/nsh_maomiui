import { dataTableReport } from "../bench/data-table/windows-results";
import { signal } from "nsh";
import manifest from "../nsh.json";
import { useRouterHost } from "./framework/router-host";
import { Window, WindowManagerProvider, useDesktopNotifications } from "./framework/platform";
import { createPlatformEnvironment, EnvironmentProvider } from "./framework/context";
import { createThemeEnvironment } from "./framework/theme";
import { createApplicationLocale } from "./application/ApplicationI18n";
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

export function App(props: {
  standalone?: boolean;
  settingsStorage?: SettingsStorage;
  ordersRepository?: OrdersRepository;
  performanceReport?: PerformanceReport | null;
} = {}) {
  const report = () => props.performanceReport === undefined ? dataTableReport : props.performanceReport;
  const pendingLeave = signal<(() => boolean) | null>(null);
  const appStore = createAppStore("overview", ({ from, retry }) => {
    if (from.name !== "settings") return true;
    if (settingsStore.status() === "submitting") return false;
    if (!settingsStore.dirty()) return true;
    if (!pendingLeave()) pendingLeave.set(retry);
    return false;
  });
  const environment = {
    theme: createThemeEnvironment(appStore.environment),
    locale: createApplicationLocale(() => appStore.environment().locale),
    platform: createPlatformEnvironment(),
  };
  const ordersRepository = props.ordersRepository ?? createMemoryOrdersRepository(demoOrders);
  const ordersStore = createOrdersStore(ordersRepository);
  const settingsStore = createSettingsStore(
    { locale: "zh-CN", density: "standard", notifications: true },
    props.settingsStorage,
    appStore.applyPreferences,
  );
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
        privateTitle: settings.hidePreview ? environment.locale.i18n.t("notifications.private") : undefined,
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
  const overviewStore = createOverviewStore(props.ordersRepository ? [] : demoOrders);
  const analyticsStore = createAnalyticsStore(overviewStore.days);

  return (
    <EnvironmentProvider environment={environment}>
      <WindowManagerProvider>
        <AppShell
          standalone={props.standalone}
          store={appStore}
          pages={{
            overview: () => <OverviewPage store={overviewStore} />,
            orders: () => <OrdersPage store={ordersStore} desktop={desktop} />,
            analytics: () => <AnalyticsPage store={analyticsStore} />,
            performance: () => <PerformancePage report={report()} />,
            settings: () => <SettingsPage store={settingsStore} desktop={desktop} leaving={!!pendingLeave()} onLeave={finishLeave} />,
            showcase: () => <ShowcasePage store={appStore} />,
          }}
        />
      </WindowManagerProvider>
    </EnvironmentProvider>
  );
}
