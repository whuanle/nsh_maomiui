import type { JSX } from "nsh";
import { useTheme, typography } from "../framework/theme";
import { Text, token, View } from "nsh";
import { Sidebar } from "./Sidebar";
import { StatusBadge } from "./Workbench";
import type { createAppStore } from "../stores/appStore";
import type { ApplicationRoute } from "../stores/appStore";
import { useI18n } from "../framework/i18n";

export interface AppShellProps {
  store: ReturnType<typeof createAppStore>;
  onNavigate?: (route: ApplicationRoute) => void;
  children: (route: ApplicationRoute) => JSX.Element;
}

export function AppShell(props: AppShellProps) {
  const theme = useTheme();
  const i18n = useI18n();
  const route = () => props.store.navigation().route;
  const sidebarVisible = () => props.store.navigation().sidebarVisible;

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
        <StatusBadge label={i18n.t("app.live")} tone="success" />
      </View>
      <View style={{ flex: 1, flexDirection: "row" }}>
        <If when={sidebarVisible()}>
          <Sidebar route={route()} onNavigate={props.onNavigate ?? props.store.navigate} />
        </If>
        <View style={{ flex: 1 }}>{props.children(route())}</View>
      </View>
    </View>
  );
}
