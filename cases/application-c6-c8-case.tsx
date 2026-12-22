import { mount } from "nsh";
import { Window } from "nsh/desktop";
import { AppShell } from "../src/application/AppShell";
import { createAppStore } from "../src/stores/appStore";
import { createOrdersStore } from "../src/stores/ordersStore";
import { createSettingsStore } from "../src/stores/settingsStore";
import { createAnalyticsStore } from "../src/stores/analyticsStore";
import { OverviewPage } from "../src/pages/Overview";
import { OrdersPage } from "../src/pages/Orders";
import { AnalyticsPage } from "../src/pages/Analytics";
import { SettingsPage } from "../src/pages/Settings";
import { ShowcasePage } from "../src/pages/Showcase";
import { ordersFixture } from "./data/orders.fixture";
import { ApplicationI18nProvider } from "../src/application/ApplicationI18n";

export function ApplicationC6C8Case() {
  const appStore = createAppStore("overview");
  const ordersStore = createOrdersStore({
    list: async (filter) => {
      const query = filter.query.trim().toLowerCase();
      return ordersFixture.filter((row) => {
        const matchesQuery = query.length === 0 || row.id.toLowerCase().includes(query) || row.customer.toLowerCase().includes(query);
        const matchesStatus = filter.status === "all" || row.status === filter.status;
        return matchesQuery && matchesStatus;
      });
    },
  });
  const settingsStore = createSettingsStore({ locale: "zh-CN", density: "standard", notifications: true });
  const analyticsStore = createAnalyticsStore();

  void ordersStore.reload();

  return (
    <ApplicationI18nProvider locale={appStore.environment().locale}>
      <AppShell
        store={appStore}
        children={(route) => {
          if (route === "orders") return <OrdersPage store={ordersStore} />;
          if (route === "analytics") return <AnalyticsPage store={analyticsStore} />;
          if (route === "settings") return <SettingsPage store={settingsStore} />;
          if (route === "showcase") return <ShowcasePage store={appStore} />;
          return <OverviewPage />;
        }}
      />
    </ApplicationI18nProvider>
  );
}

mount(() => (
  <Window id="main">
    <ApplicationC6C8Case />
  </Window>
));
