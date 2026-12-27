import { dataTableReport } from "../bench/data-table/windows-results";
import { mount } from "nsh";
import { Window } from "nsh/desktop";
import { AppShell } from "../src/workbench/application/AppShell";
import { createAppStore } from "../src/workbench/stores/appStore";
import { createOrdersStore, createMemoryOrdersRepository } from "../src/workbench/stores/ordersStore";
import { createSettingsStore } from "../src/workbench/stores/settingsStore";
import { createAnalyticsStore } from "../src/workbench/stores/analyticsStore";
import { OverviewPage } from "../src/workbench/pages/Overview";
import { PerformancePage } from "../src/workbench/pages/Performance";
import { createOverviewStore } from "../src/workbench/stores/overviewStore";
import { OrdersPage } from "../src/workbench/pages/Orders";
import { AnalyticsPage } from "../src/workbench/pages/Analytics";
import { SettingsPage } from "../src/workbench/pages/Settings";
import { ShowcasePage } from "../src/workbench/pages/Showcase";
import { ordersFixture } from "./data/orders.fixture";
import { ApplicationI18nProvider } from "../src/workbench/application/ApplicationI18n";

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
        pages={{
          overview: () => <OverviewPage store={overviewStore} />,
          orders: () => <OrdersPage store={ordersStore} />,
          analytics: () => <AnalyticsPage store={analyticsStore} />,
          performance: () => <PerformancePage report={dataTableReport} />,
          settings: () => <SettingsPage store={settingsStore} />,
          showcase: () => <ShowcasePage store={appStore} />,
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
