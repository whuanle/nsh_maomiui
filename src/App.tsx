import { signal, token, View } from "nsh";
import { createPlatformEnvironment, EnvironmentProvider } from "./framework/context";
import { createThemeEnvironment } from "./framework/theme";
import { createApplicationLocale } from "./application/ApplicationI18n";
import { AppShell } from "./application/AppShell";
import { createAppStore, type ApplicationRoute } from "./stores/appStore";
import { createOrdersStore } from "./stores/ordersStore";
import { createSettingsStore, type SettingsStorage } from "./stores/settingsStore";
import { createAnalyticsStore } from "./stores/analyticsStore";
import { OverviewPage } from "./pages/Overview";
import { OrdersPage } from "./pages/Orders";
import { AnalyticsPage } from "./pages/Analytics";
import { SettingsPage } from "./pages/Settings";
import { ShowcasePage } from "./pages/Showcase";
import type { OrderRow } from "./domain/Order";

const demoOrders: readonly OrderRow[] = [
  { id: "ORD-2026-1042", customer: "Northwind Studio", status: "processing", totalMinor: 184200, currency: "CNY", updatedAt: "2026-12-21T09:20:00+08:00" },
  { id: "ORD-2026-1041", customer: "Harbor Systems", status: "paid", totalMinor: 92350, currency: "CNY", updatedAt: "2026-12-21T08:45:00+08:00" },
  { id: "ORD-2026-1040", customer: "Keystone Labs", status: "shipped", totalMinor: 455000, currency: "CNY", updatedAt: "2026-12-20T17:10:00+08:00" },
  { id: "ORD-2026-1039", customer: "Atlas Workshop", status: "cancelled", totalMinor: 127500, currency: "CNY", updatedAt: "2026-12-20T15:32:00+08:00" },
];

export function App(props: { settingsStorage?: SettingsStorage } = {}) {
  const appStore = createAppStore("overview");
  const environment = {
    theme: createThemeEnvironment(appStore.environment),
    locale: createApplicationLocale(() => appStore.environment().locale),
    platform: createPlatformEnvironment(),
  };
  const ordersStore = createOrdersStore({
    list: async (filter) => {
      const query = filter.query.trim().toLowerCase();
      return demoOrders.filter((row) => {
        const matchesQuery = query.length === 0
          || row.id.toLowerCase().includes(query)
          || row.customer.toLowerCase().includes(query);
        const matchesStatus = filter.status === "all" || row.status === filter.status;
        return matchesQuery && matchesStatus;
      });
    },
  });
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
  const analyticsStore = createAnalyticsStore();

  ordersStore.rows.set(demoOrders);
  ordersStore.status.set("ready");

  void ordersStore.reload();

  return (
    <EnvironmentProvider environment={environment}>
      <View testID="app-root" style={{ flex: 1, backgroundColor: token("background") }}>
        <AppShell
          store={appStore}
          onNavigate={navigate}
          children={(route) => {
            if (route === "orders") return <OrdersPage store={ordersStore} />;
            if (route === "analytics") return <AnalyticsPage store={analyticsStore} />;
            if (route === "settings") return <SettingsPage store={settingsStore} leaving={!!pendingRoute()} onLeave={finishLeave} />;
            if (route === "showcase") return <ShowcasePage store={appStore} />;
            return <OverviewPage />;
          }}
        />
      </View>
    </EnvironmentProvider>
  );
}
