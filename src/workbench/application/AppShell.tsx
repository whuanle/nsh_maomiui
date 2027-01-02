import {
  useTheme, typography, availableHeight, screenSize, windowSize, useLayoutWidth, useLayoutMotion, Button, Dialog, Menu, Popover,
  Command, CommandScope, defineCommand, OverlayProvider, RouterView, type RoutePages, useI18n,
  FeedbackProvider,
} from "maomi-ui";
import { platform, reduceMotion, signal, Text, token, View } from "nsh";
import { applicationPaths, applicationRoutes } from "../domain/Shell";
import { canMount, CustomWindow, WindowTitleBar } from "maomi-ui/platform";
import { Sidebar } from "./Sidebar";
import { GalleryThemeMenu } from "./GalleryTheme";
import { PlaygroundSettings } from "./PlaygroundSettings";
import { WorkbenchBottomBar } from "./WorkbenchBottomBar";
import { StatusBadge } from "./Workbench";
import type { createAppStore } from "../stores/appStore";
import type { ApplicationRoute } from "../stores/appStore";

export interface AppShellProps {
  standalone?: boolean;
  gallery?: boolean;
  canLeave?: () => boolean | Promise<boolean>;
  store: ReturnType<typeof createAppStore>;
  pages: RoutePages<ApplicationRoute>;
}

export function AppShell(props: AppShellProps) {
  const theme = useTheme();
  const i18n = useI18n();
  const router = props.store.router;
  const route = () => router.current().name;
  const showingGallery = () => props.gallery && route() === "showcase";
  const jumping = signal(false);
  const jump = defineCommand({
    id: "workbench.jump", label: () => i18n.t("nav.jump"), shortcut: "mod+k",
    execute: () => jumping.set(true),
  });
  const layout = useLayoutWidth();
  const animateLayout = useLayoutMotion();
  const narrow = () => layout.width() < 600;
  // Leave room to drag the title even with the longest translated options and system hint.
  const settingsWidth = () => i18n.locale().startsWith("zh") ? 1060 : reduceMotion() ? 1230 : 1110;
  const bottomBar = () => narrow() || (platform.idiom === "phone" && windowSize().height < 600);
  const useMenu = () => layout.width() < 900 || bottomBar();
  const sidebarVisible = () => props.store.navigation().sidebarVisible;
  const navigate = props.store.navigate;
  const historyButtons = () => (
    <>
      <Button testID="route-back" appearance="subtle" size="small" label="←"
        accessibilityLabel={i18n.t("nav.back")} disabled={!router.canGoBack()}
        onPress={() => { jumping.set(false); router.back(); }} />
      <Button testID="route-forward" appearance="subtle" size="small" label="→"
        accessibilityLabel={i18n.t("nav.forward")} disabled={!router.canGoForward()}
        onPress={() => { jumping.set(false); router.forward(); }} />
    </>
  );
  const actions = () => (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
      <If when={useMenu() && !showingGallery()}>
        <Menu align="end"
          trigger={<Button testID="navigation-menu" appearance="subtle" size="large"
            label="☰" accessibilityLabel={i18n.t("nav.primary")} />}
          items={[
            { id: "jump", testID: "route-jump", label: i18n.t("nav.jump") },
            ...applicationRoutes.map(item => ({
              id: item, testID: "nav-" + item, label: i18n.t("nav." + item), checked: route() === item,
            })),
          ]}
          onSelect={id => {
            if (id === "jump") void jump.execute();
            else navigate(id as ApplicationRoute);
          }} />
      </If>
      <If when={showingGallery()}>
        <View desktop={{ windowDrag: false }}>
          {layout.width() >= settingsWidth() ? <PlaygroundSettings store={props.store} placement="titlebar" /> : (
            <Popover placement="bottom" align="end"
              trigger={<Button testID="gallery-settings" size="small" appearance="secondary"
                label={layout.width() < 440 ? "⚙" : i18n.t("playground.settings")}
                accessibilityLabel={i18n.t("playground.settings")} />}>
              <PlaygroundSettings store={props.store} placement="popover" />
            </Popover>
          )}
        </View>
        <GalleryThemeMenu compact={layout.width() < 560} />
      </If>
      <If when={!useMenu() && !showingGallery()}>
        {historyButtons()}
        <Button testID="route-jump" size="small" appearance="secondary"
          label={jump.label() + "  " + router.current().path} onPress={() => { void jump.execute(); }} />
        <Button testID="toggle-sidebar" size="small" appearance="subtle"
          label={i18n.t(sidebarVisible() ? "app.collapse" : "app.expand")}
          onPress={() => animateLayout(() => props.store.setSidebarVisible(!sidebarVisible()))} />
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
      <View testID="app-logo" style={{ width: theme.hasKit("macos") ? 26 : 34, height: theme.hasKit("macos") ? 26 : 34, borderRadius: theme.hasKit("macos") ? 7 : 10, alignItems: "center",
        justifyContent: "center", backgroundColor: token("primary") }}>
        <Text style={{ ...typography.subtitle, fontWeight: "800", color: token("primary-foreground") }}>M</Text>
      </View>
    </If>
  );
  const content = () => (
    <View testID="app-root" onLayout={layout.onLayout} style={{ flex: 1, backgroundColor: token("background") }}>
      <View testID="app-shell" style={{ flex: 1, flexDirection: "row", backgroundColor: token("background") }}>
        <If when={!showingGallery() && !useMenu() && sidebarVisible()}>
          <Sidebar route={route()} onNavigate={navigate} />
        </If>
        <RouterView class="flex-1 overflow-hidden" systemBack={!jumping()} transition="auto" gestureEnabled={platform.idiom === "phone"}
          router={router} pages={props.pages} />
      </View>
      <If when={!showingGallery() && bottomBar()}>
        <WorkbenchBottomBar route={route()} onNavigate={navigate} insetByWindow={!!props.standalone} />
      </If>
      <If when={jumping()}>
        <Dialog open title={i18n.t("nav.jump")} onOpenChange={jumping.set}>
          <Command autoFocus placeholder={i18n.t("nav.search")} maxHeight={Math.min(240, availableHeight() * 0.4)}
            items={applicationRoutes.map(name => ({
              id: applicationPaths[name], label: i18n.t("nav." + name) + "  " + applicationPaths[name],
              checked: name === route(),
            }))}
            onCancel={() => jumping.set(false)}
            onSelect={path => { jumping.set(false); router.push(path); }} />
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
            <If when={useMenu()}>{historyButtons()}</If>
            <View style={{ flex: 1 }} />
            <Button label={i18n.t("common.cancel")} appearance="subtle" onPress={() => jumping.set(false)} />
          </View>
        </Dialog>
      </If>
    </View>
  );
  if (!props.standalone) {
    return (
      <View style={{ flex: 1 }}>
        <WindowTitleBar embedded logo={logo()} title={i18n.t("app.title")} subtitle={narrow() ? undefined : i18n.t("app.subtitle")}
          backgroundColor={token("card")} actions={actions()} />
        <FeedbackProvider top={narrow() ? 54 : 72}>
          <OverlayProvider><CommandScope commands={[jump]}>{content()}</CommandScope></OverlayProvider>
        </FeedbackProvider>
      </View>
    );
  }
  // Leave room for the full button matrix beside the designer on larger displays.
  const gallerySize = props.gallery ? { width: screenSize().width >= 1400 ? 1360 : 1200, height: 760 } : undefined;
  return (
    <CustomWindow beforeClose={props.canLeave}
      id="main" title={props.gallery ? "Maomi UI Gallery" : i18n.t("app.title")}
      subtitle={narrow() ? undefined : props.gallery ? undefined : i18n.t("app.subtitle")} logo={logo()}
      backdrop={backdrop()} borderWidth={border() ? 1 : 0} tintOpacity={0.64}
      defaultSize={gallerySize}
      minSize={{ width: 320, height: 320 }}
      menu={<Menu items={menuItems()} onSelect={select} align="end"
        trigger={<Button testID="window-menu" appearance="subtle" size="small" label={i18n.t("app.view")} />} />}
      actions={actions()}
    >
      <CommandScope commands={[jump]}>{content()}</CommandScope>
    </CustomWindow>
  );
}
