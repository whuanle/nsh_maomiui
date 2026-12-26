import type { JSX } from "nsh";
import { useTheme, typography } from "../framework/theme";
import { Text, token, View } from "nsh";
import { Tab, Tabs } from "nsh/base";
import type { createAppStore } from "../stores/appStore";
import type { ApplicationRoute } from "../stores/appStore";
import { useI18n } from "../framework/i18n";

export interface AppShellProps {
  store: ReturnType<typeof createAppStore>;
  onNavigate?: (route: ApplicationRoute) => void;
  children: (route: ApplicationRoute) => JSX.Element;
}

const routes: readonly ApplicationRoute[] = ["overview", "orders", "analytics", "settings", "showcase"];

export function AppShell(props: AppShellProps) {
  const theme = useTheme();
  const i18n = useI18n();
  const route = () => props.store.navigation().route;
  const sidebarVisible = () => props.store.navigation().sidebarVisible;
  const routeLabel = (item: ApplicationRoute) => i18n.t(`nav.${item}`);

  return (
    <View testID="app-shell" style={{ flex: 1, backgroundColor: token("background") }}>
      <View
        style={{
          height: 60,
          flexDirection: "row",
          alignItems: "center",
          paddingHorizontal: theme.metrics.gutter,
          borderBottomWidth: 1,
          borderColor: token("border"),
          backgroundColor: token("card"),
        }}
      >
        <View
          style={{
            width: 34,
            height: 34,
            borderRadius: 10,
            alignItems: "center",
            justifyContent: "center",
            backgroundColor: token("primary"),
          }}
        >
          <Text style={{ ...typography.subtitle, fontWeight: "800", color: token("primary-foreground") }}>M</Text>
        </View>
        <View style={{ flex: 1, marginStart: 12, gap: 4 }}>
          <Text style={{ ...typography.subtitle, fontWeight: "700", color: token("foreground") }}>{i18n.t("app.title")}</Text>
          <Text style={{ ...typography.caption, color: token("muted-foreground") }}>{i18n.t("app.subtitle")}</Text>
        </View>
        <View
          style={{
            height: 28,
            flexDirection: "row",
            alignItems: "center",
            gap: 8,
            paddingHorizontal: theme.metrics.paddingX.small,
            borderWidth: 1,
            borderRadius: 14,
            borderColor: token("border"),
            backgroundColor: token("secondary"),
          }}
        >
          <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: token("chart-2") }} />
          <Text style={{ ...typography.caption, color: token("muted-foreground") }}>{i18n.t("app.live")}</Text>
        </View>
      </View>
      <View style={{ flex: 1, flexDirection: "row" }}>
        <If when={sidebarVisible()}>
          <Tabs
            accessibilityLabel={i18n.t("nav.primary")}
            style={{
              width: 210,
              padding: theme.metrics.paddingX.medium,
              gap: 4,
              borderEndWidth: 1,
              borderColor: token("border"),
              backgroundColor: token("card"),
            }}
          >
            {routes.map((item) => (
              <Tab
                testID={`nav-${item}`}
                selected={route() === item}
                onPress={() => (props.onNavigate ?? props.store.navigate)(item)}
                accessibilityLabel={routeLabel(item)}
                style={{
                  height: theme.metrics.row.large,
                  justifyContent: "center",
                  paddingHorizontal: theme.metrics.paddingX.medium,
                  borderRadius: 8,
                  borderWidth: 1,
                  borderColor: route() === item ? token("primary") : "transparent",
                  backgroundColor: route() === item ? token("accent") : "transparent",
                }}
                hoverStyle={route() === item ? undefined : { backgroundColor: token("secondary") }}
                activeStyle={{ opacity: 0.82 }}
                focusVisibleStyle={{ borderColor: token("ring"), outlineStyle: "solid", outlineWidth: 2, outlineColor: token("ring") }}
              >
                <Text
                  style={{
                    ...typography.body,
                    fontWeight: route() === item ? "700" : "500",
                    color: route() === item ? token("primary") : token("muted-foreground"),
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
