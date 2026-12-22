import type { JSX } from "nsh";
import { Text, View } from "nsh";
import { Tab, Tabs } from "nsh/base";
import type { createAppStore } from "../stores/appStore";
import type { ApplicationRoute } from "../stores/appStore";
import { useI18n } from "../framework/i18n";

export interface AppShellProps {
  store: ReturnType<typeof createAppStore>;
  children: (route: ApplicationRoute) => JSX.Element;
}

const routes: readonly ApplicationRoute[] = ["overview", "orders", "analytics", "settings", "showcase"];

export function AppShell(props: AppShellProps) {
  const i18n = useI18n();
  const route = () => props.store.navigation().route;
  const sidebarVisible = () => props.store.navigation().sidebarVisible;
  const routeLabel = (item: ApplicationRoute) => i18n.t(`nav.${item}`);

  return (
    <View testID="app-shell" style={{ flex: 1, backgroundColor: "#f4f7fb" }}>
      <View
        style={{
          height: 60,
          flexDirection: "row",
          alignItems: "center",
          paddingHorizontal: 18,
          borderBottomWidth: 1,
          borderColor: "#e2e8f0",
          backgroundColor: "#ffffff",
          boxShadow: "0 2px 10px rgba(15, 23, 42, 0.04)",
        }}
      >
        <View
          style={{
            width: 34,
            height: 34,
            borderRadius: 10,
            alignItems: "center",
            justifyContent: "center",
            backgroundColor: "#1d6fd8",
            boxShadow: "0 5px 14px rgba(29, 111, 216, 0.22)",
          }}
        >
          <Text style={{ fontSize: 16, fontWeight: "800", color: "#ffffff" }}>M</Text>
        </View>
        <View style={{ flex: 1, marginStart: 10, gap: 1 }}>
          <Text style={{ fontSize: 16, fontWeight: "700", color: "#172033" }}>{i18n.t("app.title")}</Text>
          <Text style={{ fontSize: 11, color: "#7b8798" }}>{i18n.t("app.subtitle")}</Text>
        </View>
        <View
          style={{
            height: 28,
            flexDirection: "row",
            alignItems: "center",
            gap: 6,
            paddingHorizontal: 10,
            borderWidth: 1,
            borderRadius: 14,
            borderColor: "#dfe7f1",
            backgroundColor: "#f8fafc",
          }}
        >
          <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: "#22a06b" }} />
          <Text style={{ fontSize: 11, color: "#566174" }}>{i18n.t("app.live")}</Text>
        </View>
      </View>
      <View style={{ flex: 1, flexDirection: "row" }}>
        <If when={sidebarVisible()}>
          <Tabs
            accessibilityLabel={i18n.t("nav.primary")}
            style={{
              width: 210,
              padding: 12,
              gap: 5,
              borderEndWidth: 1,
              borderColor: "#e2e8f0",
              backgroundColor: "#ffffff",
            }}
          >
            {routes.map((item) => (
              <Tab
                testID={`nav-${item}`}
                selected={route() === item}
                onPress={() => props.store.navigate(item)}
                accessibilityLabel={routeLabel(item)}
                style={{
                  height: 40,
                  justifyContent: "center",
                  paddingHorizontal: 12,
                  borderRadius: 8,
                  borderWidth: 1,
                  borderColor: route() === item ? "#d9e6f7" : "transparent",
                  backgroundColor: route() === item ? "#edf4fd" : "transparent",
                }}
                hoverStyle={route() === item ? undefined : { backgroundColor: "#f5f7fa" }}
                activeStyle={{ opacity: 0.82 }}
                focusVisibleStyle={{ borderColor: "#1d6fd8", outlineStyle: "solid", outlineWidth: 2, outlineColor: "#1d6fd8" }}
              >
                <Text
                  style={{
                    fontSize: 13,
                    fontWeight: route() === item ? "700" : "500",
                    color: route() === item ? "#1d5fa8" : "#5f6978",
                  }}
                >
                  {routeLabel(item)}
                </Text>
              </Tab>
            ))}
          </Tabs>
        </If>
        <View style={{ flex: 1 }}>{props.children(route())}</View>
      </View>
    </View>
  );
}

