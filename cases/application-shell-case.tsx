import { mount, signal, Text, View } from "nsh";
import { Tab, Tabs } from "nsh/base";
import { Window } from "nsh/desktop";
import { useI18n } from "../src/framework/i18n";
import { ApplicationI18nProvider } from "../src/application/ApplicationI18n";

export type ShellRoute = "overview" | "orders" | "analytics" | "settings" | "showcase";

export function ApplicationShellCase() {
  const i18n = useI18n();
  const route = signal<ShellRoute>("overview");
  const routes: readonly ShellRoute[] = ["overview", "orders", "analytics", "settings", "showcase"];

  return (
    <View testID="application-shell-case" style={{ flex: 1 }}>
      <View style={{ height: 52, flexDirection: "row", alignItems: "center", paddingHorizontal: 16, borderBottomWidth: 1 }}>
        <Text style={{ flex: 1, fontSize: 16, fontWeight: "600" }}>{i18n.t("app.title")}</Text>
        <Text style={{ fontSize: 12 }}>{i18n.t("case.environment")}</Text>
      </View>
      <View style={{ flex: 1, flexDirection: "row" }}>
        <Tabs accessibilityLabel={i18n.t("nav.primary")} style={{ width: 180, padding: 8, gap: 4, borderEndWidth: 1 }}>
          {routes.map((item) => (
            <Tab
              testID={`nav-${item}`}
              selected={route() === item}
              onPress={() => route.set(item)}
              accessibilityLabel={i18n.t(`nav.${item}`)}
              style={{ height: 36, justifyContent: "center", paddingHorizontal: 10, borderRadius: 6 }}
            >
              <Text>{i18n.t(`nav.${item}`)}</Text>
            </Tab>
          ))}
        </Tabs>
        <View style={{ flex: 1, padding: 16 }}>
          <Text style={{ fontSize: 18, fontWeight: "600" }}>{i18n.t(`nav.${route()}`)}</Text>
          <Text>{i18n.t("case.routeBoundary")}</Text>
        </View>
      </View>
    </View>
  );
}

mount(() => (
  <Window id="main">
    <ApplicationI18nProvider locale="zh-CN">
      <ApplicationShellCase />
    </ApplicationI18nProvider>
  </Window>
));

