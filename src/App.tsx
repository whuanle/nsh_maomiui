import { dataTableReport } from "../bench/data-table/windows-results";
import { signal } from "nsh";
import { Window, useDesktopNotifications } from "./framework/platform";
import { createPlatformEnvironment, EnvironmentProvider } from "./framework/context";
import { createThemeEnvironment } from "./framework/theme";
import { createApplicationLocale } from "./application/ApplicationI18n";
import { AppShell } from "./application/AppShell";
import { createAppStore, type ApplicationRoute } from "./stores/appStore";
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
  const appStore = createAppStore("overview");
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
  const pendingRoute = signal<ApplicationRoute | null>(null);
  const navigate = (route: ApplicationRoute) => {
    if (appStore.navigation().route === "settings" && route !== "settings") {
      if (settingsStore.status() === "submitting") return;
      if (settingsStore.dirty()) {
        pendingRoute.set(route);
        return;
      }
    }
    appStore.navigate(route);
  };
  const finishLeave = (discard: boolean) => {
    const route = pendingRoute();
    pendingRoute.set(null);
    if (discard && route) appStore.navigate(route);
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
      if (appStore.navigation().route !== route) navigate(route);
      void desktop.close(id);
    },
  });
  const overviewStore = createOverviewStore(props.ordersRepository ? [] : demoOrders);
  const analyticsStore = createAnalyticsStore(overviewStore.days);

  return (
    <EnvironmentProvider environment={environment}>
      <AppShell
        standalone={props.standalone}
        store={appStore}
        onNavigate={navigate}
        children={(route) => {
          if (route === "orders") return <OrdersPage store={ordersStore} desktop={desktop} />;
          if (route === "analytics") return <AnalyticsPage store={analyticsStore} />;
          if (route === "performance") return <PerformancePage report={report()} />;
          if (route === "settings") return <SettingsPage store={settingsStore} desktop={desktop} leaving={!!pendingRoute()} onLeave={finishLeave} />;
          if (route === "showcase") return <ShowcasePage store={appStore} />;
          return <OverviewPage store={overviewStore} />;
        }}
      />
    </EnvironmentProvider>
  );
}
