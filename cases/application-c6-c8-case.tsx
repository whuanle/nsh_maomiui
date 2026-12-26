import { dataTableReport } from "../bench/data-table/windows-results";
import { mount } from "nsh";
import { Window } from "nsh/desktop";
import { AppShell } from "../src/application/AppShell";
import { createAppStore } from "../src/stores/appStore";
import { createOrdersStore, createMemoryOrdersRepository } from "../src/stores/ordersStore";
import { createSettingsStore } from "../src/stores/settingsStore";
import { createAnalyticsStore } from "../src/stores/analyticsStore";
import { OverviewPage } from "../src/pages/Overview";
import { PerformancePage } from "../src/pages/Performance";
import { createOverviewStore } from "../src/stores/overviewStore";
import { OrdersPage } from "../src/pages/Orders";
import { AnalyticsPage } from "../src/pages/Analytics";
import { SettingsPage } from "../src/pages/Settings";
import { ShowcasePage } from "../src/pages/Showcase";
import { ordersFixture } from "./data/orders.fixture";
import { ApplicationI18nProvider } from "../src/application/ApplicationI18n";

export function ApplicationC6C8Case() {
  const appStore = createAppStore("overview");
  const ordersRepository = createMemoryOrdersRepository(ordersFixture);
  const ordersStore = createOrdersStore(ordersRepository);
  const settingsStore = createSettingsStore({ locale: "zh-CN", density: "standard", notifications: true });
  const overviewStore = createOverviewStore(ordersFixture);
  const analyticsStore = createAnalyticsStore(overviewStore.days);

  return (
    <ApplicationI18nProvider locale={appStore.environment().locale}>
      <AppShell
        store={appStore}
        children={(route) => {
          if (route === "orders") return <OrdersPage store={ordersStore} />;
          if (route === "analytics") return <AnalyticsPage store={analyticsStore} />;
          if (route === "performance") return <PerformancePage report={dataTableReport} />;
          if (route === "settings") return <SettingsPage store={settingsStore} />;
          if (route === "showcase") return <ShowcasePage store={appStore} />;
          return <OverviewPage store={overviewStore} />;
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
