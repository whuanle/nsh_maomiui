import { safeAreaInsets, signal, View } from "nsh";
import { isAvailable as hasSystemBar } from "nsh/mobile";
import type { ApplicationRoute } from "../domain/Shell";
import { BottomNavigation, type BottomNavigationItem } from "../../framework/ui/layout/bottom-navigation";
import { Sheet } from "../../framework/ui/composites/composites";
import { Button } from "../../framework/ui/controls/controls";
import { useI18n } from "../../framework/ui/design/i18n";

type Destination = "overview" | "orders" | "analytics" | "settings" | "more";
const extraRoutes = ["performance", "showcase"] as const;

export function WorkbenchBottomBar(props: {
  route: ApplicationRoute;
  onNavigate: (route: ApplicationRoute) => void;
  insetByWindow: boolean;
}) {
  const i18n = useI18n();
  const insets = safeAreaInsets();
  const more = signal(false);
  const selected = (): Destination => {
    const route = props.route;
    return more() || route === "performance" || route === "showcase" ? "more" : route;
  };
  const items = (): BottomNavigationItem<Destination>[] => [
    { key: "overview", label: i18n.t("nav.overview"), icon: "home", testID: "bottom-overview" },
    { key: "orders", label: i18n.t("nav.orders"), icon: "orders", testID: "bottom-orders" },
    { key: "analytics", label: i18n.t("nav.analytics"), icon: "chart", testID: "bottom-analytics" },
    { key: "settings", label: i18n.t("nav.settings"), icon: "settings", testID: "bottom-settings" },
    { key: "more", label: i18n.t("nav.more"), icon: "more", testID: "bottom-more" },
  ];
  return (
    <>
      {/* The native bar includes the gesture area in its measured height. */}
      <View style={{ flexShrink: 0, marginBottom: props.insetByWindow && hasSystemBar ? -insets().bottom : 0 }}>
        <BottomNavigation<Destination> testID="workbench-bottom" items={items()} value={selected()}
          accessibilityLabel={i18n.t("nav.primary")} safeArea={!props.insetByWindow}
          onValueChange={key => {
            if (key === "more") more.set(true);
            else props.onNavigate(key);
          }} />
      </View>
      <Sheet testID="bottom-menu" title={i18n.t("nav.more")} open={more()} onOpenChange={more.set} grabber>
        <View style={{ gap: 10, paddingVertical: 12 }}>
          {extraRoutes.map(route => (
            <Button testID={"bottom-" + route} label={i18n.t("nav." + route)} size="large"
              appearance={props.route === route ? "primary" : "secondary"}
              onPress={() => {
                more.set(false);
                props.onNavigate(route);
              }} />
          ))}
        </View>
      </Sheet>
    </>
  );
}
