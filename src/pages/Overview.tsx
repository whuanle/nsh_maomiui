import { Text, token, View } from "nsh";
import { Bar, Plot, PlotAxis } from "nsh/base/plot";
import { Button } from "../framework/controls";
import { typography, useTheme } from "../framework/theme";
import { useI18n } from "../framework/i18n";
import { createOverviewStore } from "../stores/overviewStore";

export interface OverviewPageProps {
  store?: ReturnType<typeof createOverviewStore>;
}

const fallbackStore = createOverviewStore();

export function OverviewPage(props: OverviewPageProps = {}) {
  const i18n = useI18n();
  const theme = useTheme();
  const store = props.store ?? fallbackStore;
  const weekdayLabels: Record<string, string> = {
    Mon: i18n.locale() === "zh-CN" ? "周一" : "Mon",
    Tue: i18n.locale() === "zh-CN" ? "周二" : "Tue",
    Wed: i18n.locale() === "zh-CN" ? "周三" : "Wed",
    Thu: i18n.locale() === "zh-CN" ? "周四" : "Thu",
    Fri: i18n.locale() === "zh-CN" ? "周五" : "Fri",
    Sat: i18n.locale() === "zh-CN" ? "周六" : "Sat",
    Sun: i18n.locale() === "zh-CN" ? "周日" : "Sun",
  };

  return (
    <View testID="overview-page" style={{ flex: 1, gap: 12, padding: theme.metrics.gutter, backgroundColor: theme.tokens.canvas }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={{ ...typography.heading, fontWeight: "750", color: theme.tokens.text, letterSpacing: -0.4 }}>{i18n.t("overview.title")}</Text>
          <Text style={{ ...typography.caption, color: theme.tokens.textSecondary }}>{i18n.t("overview.subtitle")}</Text>
        </View>
        <Button
          label={i18n.t("overview.refresh")}
          appearance="secondary"
          loading={store.status() === "loading"}
          onPress={() => void store.refresh()}
        />
      </View>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 12 }}>
        <Each of={store.kpis()} key={(kpi) => kpi.id}>
          {(kpi) => (
            <View
              testID={`kpi-${kpi().id}`}
              style={{
                minWidth: 180,
                flex: 1,
                minHeight: 112,
                gap: 8,
                padding: theme.metrics.panel,
                borderWidth: 1,
                borderRadius: 8,
                borderColor: theme.tokens.border,
                backgroundColor: theme.tokens.base,
              }}
            >
              <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                <View
                  style={{
                    width: 8,
                    height: 8,
                    borderRadius: 4,
                    backgroundColor: kpi().trend >= 0 ? token("chart-2") : theme.tokens.danger,
                  }}
                />
                <Text style={{ flex: 1, ...typography.caption, fontWeight: "600", color: theme.tokens.textSecondary }}>
                  {i18n.t(`kpi.${kpi().id}`)}
                </Text>
                <View
                  style={{
                    height: 22,
                    justifyContent: "center",
                    paddingHorizontal: 8,
                    borderRadius: 11,
                    backgroundColor: token("muted"),
                  }}
                >
                  <Text style={{ ...typography.caption, fontWeight: "700", color: kpi().trend >= 0 ? token("chart-2") : theme.tokens.danger }}>
                    {kpi().trend >= 0 ? "+" : ""}{i18n.formatPercent(kpi().trend / 100)}
                  </Text>
                </View>
              </View>
              <Text style={{ ...typography.display, fontWeight: "800", color: theme.tokens.text, letterSpacing: -0.8 }}>
                {kpi().id === "conversion" ? `${i18n.formatNumber(kpi().value)}%` : i18n.formatNumber(kpi().value)}
              </Text>
              <Text style={{ ...typography.caption, color: theme.tokens.textSecondary }}>{i18n.t("overview.vsLastPeriod")}</Text>
            </View>
          )}
        </Each>
      </View>

      <View style={{ flex: 1, minHeight: 260, flexDirection: "row", gap: 12 }}>
        <View
          style={{
            flex: 1,
            minWidth: 420,
            gap: 8,
            padding: theme.metrics.panel,
            borderWidth: 1,
            borderRadius: 8,
            borderColor: theme.tokens.border,
            backgroundColor: theme.tokens.base,
          }}
        >
          <View style={{ flexDirection: "row", alignItems: "center" }}>
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={{ ...typography.subtitle, fontWeight: "700", color: theme.tokens.text }}>{i18n.t("overview.revenueChart")}</Text>
              <Text style={{ ...typography.caption, color: theme.tokens.textSecondary }}>{i18n.t("overview.revenueChartHint")}</Text>
            </View>
            <View style={{ height: 24, justifyContent: "center", paddingHorizontal: 8, borderRadius: 8, backgroundColor: theme.tokens.selected }}>
              <Text style={{ ...typography.caption, fontWeight: "700", color: theme.tokens.accent }}>{i18n.t("overview.last7Days")}</Text>
            </View>
          </View>
          <Plot
            testID="overview-revenue-chart"
            data={[...store.chart()]}
            x="label"
            y="revenue"
            xScale={{ type: "band", paddingInner: 0.22, paddingOuter: 0.12 }}
            yScale={{ type: "linear" }}
            accessibilityLabel={i18n.t("overview.revenueChart")}
            tooltipPlacement="top"
            style={{ flex: 1, minHeight: 160, marginLeft: 40, marginRight: 8, marginTop: 8, marginBottom: 28, backgroundColor: theme.tokens.base }}
          >
            <PlotAxis
              placement="bottom" labelStyle={{ ...typography.caption, color: theme.tokens.textSecondary, paddingTop: 8 }}
              tickValues={[0, 1, 2, 3, 4, 5, 6]}
              format={(value) => {
                const label = store.chart()[value]?.label ?? "";
                return weekdayLabels[label] ?? label;
              }}
            />
            <PlotAxis placement="left" ticks={5} labelStyle={{ ...typography.caption, color: theme.tokens.textSecondary, paddingRight: 8 }} />
            <Bar value="revenue" cornerRadii={5} class="fill-chart-1" />
          </Plot>
        </View>

        <View
          style={{
            width: 280,
            gap: 6,
            padding: theme.metrics.panel,
            borderWidth: 1,
            borderRadius: 8,
            borderColor: theme.tokens.border,
            backgroundColor: theme.tokens.base,
          }}
        >
          <View style={{ flexDirection: "row", alignItems: "center", marginBottom: 4 }}>
            <Text style={{ flex: 1, ...typography.subtitle, fontWeight: "700", color: theme.tokens.text }}>{i18n.t("overview.activity")}</Text>
            <Text style={{ ...typography.caption, color: theme.tokens.textSecondary }}>{i18n.t("overview.today")}</Text>
          </View>
          <Each of={store.activity()} key={(item) => item.id}>
            {(item) => (
              <View
                style={{
                  minHeight: theme.metrics.row.large + 16,
                  flexDirection: "row",
                  alignItems: "center",
                  gap: 10,
                  borderBottomWidth: 1,
                  borderColor: theme.tokens.border,
                }}
              >
                <View style={{ width: 34, height: 34, borderRadius: 17, alignItems: "center", justifyContent: "center", backgroundColor: theme.tokens.selected }}>
                  <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: theme.tokens.accent }} />
                </View>
                <View style={{ flex: 1, gap: 3 }}>
                  <Text style={{ ...typography.caption, fontWeight: "700", color: theme.tokens.text }}>{item().orderId}</Text>
                  <Text style={{ ...typography.caption, color: theme.tokens.textSecondary }}>{i18n.t(item().description)}</Text>
                </View>
              </View>
            )}
          </Each>
        </View>
      </View>
    </View>
  );
}
