import type { JSX } from "nsh";
import { useTheme, typography } from "../framework/theme";
import { computed, platform, signal, Text, token, View, windowSize } from "nsh";
import { useLayoutWidth } from "../framework/layout";
import { applicationRoutes } from "../domain/Shell";
import { Button } from "../framework/controls";
import { Menu } from "../framework/composites";
import { canMount, CustomWindow, WindowTitleBar } from "../framework/platform";
import { Sidebar } from "./Sidebar";
import { WorkbenchBottomBar } from "./WorkbenchBottomBar";
import { StatusBadge } from "./Workbench";
import type { createAppStore } from "../stores/appStore";
import type { ApplicationRoute } from "../stores/appStore";
import { useI18n } from "../framework/i18n";
import { FeedbackProvider } from "../framework/feedback";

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
  const layout = useLayoutWidth();
  const narrow = () => layout.width() < 600;
  const bottomBar = () => narrow() || (platform.idiom === "phone" && windowSize().height < 600);
  const useMenu = () => layout.width() < 900 || bottomBar();
  const sidebarVisible = () => props.store.navigation().sidebarVisible;
  const navigate = (next: ApplicationRoute) => (props.onNavigate ?? props.store.navigate)(next);
  const actions = () => (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
      <If when={useMenu()}>
        <Menu align="end"
          trigger={<Button testID="navigation-menu" appearance="subtle" size="large"
            label="☰" accessibilityLabel={i18n.t("nav.primary")} />}
          items={applicationRoutes.map(item => ({
            id: item, testID: "nav-" + item, label: i18n.t("nav." + item), checked: route() === item,
          }))}
          onSelect={id => navigate(id as ApplicationRoute)} />
      </If>
      <If when={!useMenu()}>
        <Button testID="toggle-sidebar" size="small" appearance="subtle"
          label={i18n.t(sidebarVisible() ? "app.collapse" : "app.expand")}
          onPress={() => props.store.setSidebarVisible(!sidebarVisible())} />
        <StatusBadge label={i18n.t("app.live")} tone="success" />
      </If>
    </View>
  );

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
    <If when={!narrow()}>
      <View style={{ width: 34, height: 34, borderRadius: 10, alignItems: "center",
        justifyContent: "center", backgroundColor: token("primary") }}>
        <Text style={{ ...typography.subtitle, fontWeight: "800", color: token("primary-foreground") }}>M</Text>
      </View>
    </If>
  );
  const content = () => (
    <View testID="app-root" onLayout={layout.onLayout} style={{ flex: 1, backgroundColor: token("background") }}>
      <View testID="app-shell" style={{ flex: 1, flexDirection: "row", backgroundColor: token("background") }}>
        <If when={!useMenu() && sidebarVisible()}>
          <Sidebar route={route()} onNavigate={navigate} />
        </If>
        <View style={{ flex: 1 }}>{props.children(route())}</View>
      </View>
      <If when={bottomBar()}>
        <WorkbenchBottomBar route={route()} onNavigate={navigate} insetByWindow={!!props.standalone} />
      </If>
    </View>
  );
  if (!props.standalone) {
    return (
      <View style={{ flex: 1 }}>
        <WindowTitleBar embedded logo={logo()} title={i18n.t("app.title")} subtitle={narrow() ? undefined : i18n.t("app.subtitle")}
          backgroundColor={token("card")} actions={actions()} />
        <FeedbackProvider top={narrow() ? 54 : 72}>{content()}</FeedbackProvider>
      </View>
    );
  }
  return (
    <CustomWindow
      id="main" title={i18n.t("app.title")} subtitle={narrow() ? undefined : i18n.t("app.subtitle")} logo={logo()}
      backdrop={backdrop()} borderWidth={border() ? 1 : 0} tintOpacity={0.64}
      minSize={{ width: 320, height: 320 }}
      menu={<Menu items={menuItems()} onSelect={select} align="end"
        trigger={<Button testID="window-menu" appearance="subtle" size="small" label={i18n.t("app.view")} />} />}
      actions={actions()}
    >
      {content()}
    </CustomWindow>
  );
}
