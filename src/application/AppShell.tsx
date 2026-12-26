import type { JSX } from "nsh";
import { useTheme, typography } from "../framework/theme";
import { computed, signal, Text, token, View, windowSize } from "nsh";
import { Button } from "../framework/controls";
import { Menu } from "../framework/composites";
import { canMount, CustomWindow, WindowTitleBar } from "../framework/platform";
import { Sidebar } from "./Sidebar";
import { StatusBadge } from "./Workbench";
import type { createAppStore } from "../stores/appStore";
import type { ApplicationRoute } from "../stores/appStore";
import { useI18n } from "../framework/i18n";

export interface AppShellProps {
  standalone?: boolean;
  store: ReturnType<typeof createAppStore>;
  onNavigate?: (route: ApplicationRoute) => void;
  children: (route: ApplicationRoute) => JSX.Element;
}

export function AppShell(props: AppShellProps) {
  const theme = useTheme();
  const i18n = useI18n();
  const route = computed(() => props.store.navigation().route);
  const sidebarVisible = () => props.store.navigation().sidebarVisible;

  const backdrop = signal<"none" | "window" | "popover">("popover");
  const border = signal(true);
  const menuItems = () => [
    { id: "theme", label: i18n.t("app.toggleTheme") },
    ...(canMount("Window") ? [
      { id: "none", label: i18n.t("app.solid"), checked: backdrop() === "none" },
      { id: "window", label: "Mica", checked: backdrop() === "window" },
      { id: "popover", label: i18n.t("app.blur"), checked: backdrop() === "popover" },
      { id: "border", label: i18n.t("app.border"), checked: border() },
    ] : []),
  ];
  const select = (id: string) => {
    if (id === "theme") props.store.setAppearance(theme.appearance === "dark" ? "light" : "dark");
    if (id === "border") border.set(!border());
    if (id === "none" || id === "window" || id === "popover") backdrop.set(id);
  };
  const logo = () => (
    <View style={{ width: 34, height: 34, borderRadius: 10, alignItems: "center",
      justifyContent: "center", backgroundColor: token("primary") }}>
      <Text style={{ ...typography.subtitle, fontWeight: "800", color: token("primary-foreground") }}>M</Text>
    </View>
  );
  const content = () => (
    <View testID="app-root" style={{ flex: 1, backgroundColor: token("background") }}>
      <View testID="app-shell" style={{ flex: 1, flexDirection: "row", backgroundColor: token("background") }}>
        <If when={sidebarVisible()}>
          <Sidebar route={route()} onNavigate={props.onNavigate ?? props.store.navigate} />
        </If>
        <View style={{ flex: 1 }}>{props.children(route())}</View>
      </View>
    </View>
  );
  if (!props.standalone) {
    return (
      <View style={{ flex: 1 }}>
        <WindowTitleBar embedded logo={logo()} title={i18n.t("app.title")} subtitle={i18n.t("app.subtitle")}
          backgroundColor={token("card")} actions={<StatusBadge label={i18n.t("app.live")} tone="success" />} />
        {content()}
      </View>
    );
  }
  return (
    <CustomWindow
      id="main" title={i18n.t("app.title")} subtitle={i18n.t("app.subtitle")} logo={logo()}
      backdrop={backdrop()} borderWidth={border() ? 1 : 0} tintOpacity={0.64}
      minSize={{ width: 620, height: 420 }}
      menu={<Menu items={menuItems()} onSelect={select} align="end"
        trigger={<Button testID="window-menu" appearance="subtle" size="small" label={i18n.t("app.view")} />} />}
      actions={
        <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
          <Button testID="toggle-sidebar" size="small" appearance="subtle"
            label={i18n.t(sidebarVisible() ? "app.collapse" : "app.expand")}
            onPress={() => props.store.setSidebarVisible(!sidebarVisible())} />
          <If when={windowSize().width >= 760}>
            <StatusBadge label={i18n.t("app.live")} tone="success" />
          </If>
        </View>
      }
    >
      {content()}
    </CustomWindow>
  );
}
