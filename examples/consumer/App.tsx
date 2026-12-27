import { mount, signal } from "nsh";
import { Button, createThemeEnvironment, ThemeProvider, useAppLinks, View } from "maomi-ui";
import manifest from "./nsh.json";
import { CustomWindow } from "maomi-ui/platform";
import { OrdersPage, type Order } from "./OrdersPage";
import { SettingsPage, type Settings } from "./SettingsPage";

mount(() => {
  const page = signal<"settings" | "orders">("settings");
  let leaveOrders: (() => void) | undefined;
  const showSettings = () => {
    leaveOrders?.();
    leaveOrders = undefined;
    page.set("settings");
  };
  useAppLinks({
    schemes: manifest.schemes, focusWindow: "main",
    accept: link => link.path === "/orders" || link.path === "/settings",
    onOpen(link) {
      if (link.path === "/settings") showSettings();
      else page.set("orders");
    },
  });
  const settings = signal<Settings>({ operator: "", compact: false });
  const orders = signal<Order[]>([
    { id: "PO-101", customer: "云杉", shipped: false },
    { id: "PO-102", customer: "竹林", shipped: false },
    { id: "PO-103", customer: "松涛 Studio", shipped: true },
  ]);
  const theme = createThemeEnvironment(() => ({
    appearance: "light", density: settings().compact ? "compact" : "standard", motion: "normal",
  }));

  return (
    <ThemeProvider value={theme}>
      <CustomWindow id="main" title="发货管理" backdrop="window" defaultSize={{ width: 820, height: 560 }}>
        <View style={{ flex: 1, padding: 20, gap: 16, backgroundColor: theme.tokens.canvas }}>
          <View style={{ flexDirection: "row", gap: 8 }}>
            <Button label="设置" testID="settings" selected={page() === "settings"}
              appearance={page() === "settings" ? "primary" : "secondary"} onPress={showSettings} />
            <Button label="订单" testID="orders" selected={page() === "orders"}
              appearance={page() === "orders" ? "primary" : "secondary"} onPress={() => page.set("orders")} />
          </View>
          <If when={page() === "settings"}>
            <SettingsPage saved={settings()} onSave={settings.set} />
          </If>
          <If when={page() === "orders"}>
            <OrdersPage orders={orders()} operator={settings().operator}
              beforeLeave={release => leaveOrders = release}
              onShip={id => orders.update(rows => rows.map(row => row.id === id ? { ...row, shipped: true } : row))} />
          </If>
        </View>
      </CustomWindow>
    </ThemeProvider>
  );
});
