import { Scroll, Text, token } from "nsh";
import { Tab, Tabs } from "nsh/base";
import { applicationRoutes, type ApplicationRoute } from "../domain/Shell";
import { useI18n } from "../../framework/ui/design/i18n";
import { typography, useTheme } from "../../framework/ui/design/theme";

export function Sidebar(props: { route: ApplicationRoute; onNavigate: (route: ApplicationRoute) => void }) {
  const theme = useTheme();
  const i18n = useI18n();
  const routeLabel = (item: ApplicationRoute) => i18n.t(`nav.${item}`);
  return (
    <Scroll style={{ width: 210, backgroundColor: token("card"), borderEndWidth: 1, borderColor: token("border") }}>
      <Tabs
        orientation="vertical"
        accessibilityLabel={i18n.t("nav.primary")}
        style={{
          padding: theme.metrics.paddingX.medium,
          gap: 4,
        }}
      >
        {applicationRoutes.map((item) => (
          <Tab
            testID={`nav-${item}`}
            selected={props.route === item}
            onPress={() => props.onNavigate(item)}
            accessibilityLabel={routeLabel(item)}
            style={{
              height: theme.metrics.row.large,
              justifyContent: "center",
              paddingHorizontal: theme.metrics.paddingX.medium,
              borderRadius: 8,
              borderWidth: 1,
              borderColor: props.route === item ? token("primary") : "transparent",
              backgroundColor: props.route === item ? token("accent") : "transparent",
            }}
            hoverStyle={props.route === item ? undefined : { backgroundColor: token("secondary") }}
            activeStyle={{ opacity: 0.82 }}
            focusVisibleStyle={{ borderColor: token("ring"), outlineStyle: "solid", outlineWidth: 2, outlineColor: token("ring") }}
          >
            <Text
              style={{
                ...typography.body,
                fontWeight: props.route === item ? "700" : "500",
                color: props.route === item ? token("primary") : token("muted-foreground"),
              }}
            >
              {routeLabel(item)}
            </Text>
          </Tab>
        ))}
      </Tabs>
    </Scroll>
  );
}
