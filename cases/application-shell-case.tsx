import { mount, signal, Text, View } from "nsh";
import { Sidebar } from "../src/workbench/application/Sidebar";
import type { ApplicationRoute } from "../src/workbench/domain/Shell";
import { Window } from "nsh/desktop";
import { useI18n } from "../src/framework/ui/design/i18n";
import { ApplicationI18nProvider } from "../src/workbench/application/ApplicationI18n";

export type ShellRoute = ApplicationRoute;

export function ApplicationShellCase() {
  const i18n = useI18n();
  const route = signal<ShellRoute>("overview");

  return (
    <View testID="application-shell-case" style={{ flex: 1 }}>
      <View style={{ height: 52, flexDirection: "row", alignItems: "center", paddingHorizontal: 16, borderBottomWidth: 1 }}>
        <Text style={{ flex: 1, fontSize: 16, fontWeight: "600" }}>{i18n.t("app.title")}</Text>
        <Text style={{ fontSize: 12 }}>{i18n.t("case.environment")}</Text>
      </View>
      <View style={{ flex: 1, flexDirection: "row" }}>
        <Sidebar route={route()} onNavigate={(item) => route.set(item)} />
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

