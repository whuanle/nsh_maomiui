import { Text, token, View } from "nsh";
import { Bar, Plot, PlotAxis } from "nsh/base/plot";
import { useI18n } from "../framework/i18n";
import { createOverviewStore } from "../stores/overviewStore";

export interface OverviewPageProps {
  store?: ReturnType<typeof createOverviewStore>;
}

const fallbackStore = createOverviewStore();

export function OverviewPage(props: OverviewPageProps = {}) {
  const i18n = useI18n();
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
    <View testID="overview-page" style={{ flex: 1, gap: 14, padding: 20, backgroundColor: "#f4f7fb" }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={{ fontSize: 24, fontWeight: "750", color: "#172033", letterSpacing: -0.4 }}>{i18n.t("overview.title")}</Text>
          <Text style={{ fontSize: 12, color: "#7b8798" }}>{i18n.t("overview.subtitle")}</Text>
        </View>
        <View
          role="button"
          accessibilityLabel={i18n.t("overview.refresh")}
          onPress={() => void store.refresh()}
          style={{
            height: 36,
            justifyContent: "center",
            paddingHorizontal: 14,
            borderWidth: 1,
            borderRadius: 8,
            borderColor: "#d6e2f0",
            backgroundColor: "#ffffff",
            boxShadow: "0 2px 8px rgba(15, 23, 42, 0.05)",
          }}
          hoverStyle={{ backgroundColor: "#f8fafc" }}
          activeStyle={{ opacity: 0.82 }}
        >
          <Text style={{ fontSize: 12, fontWeight: "600", color: "#40516b" }}>
            {store.status() === "loading" ? i18n.t("common.loading") : i18n.t("overview.refresh")}
          </Text>
        </View>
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
                padding: 14,
                borderWidth: 1,
                borderRadius: 12,
                borderColor: "#dde6f1",
                backgroundColor: "#ffffff",
                boxShadow: "0 6px 18px rgba(31, 45, 61, 0.055)",
              }}
            >
              <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                <View
                  style={{
                    width: 8,
                    height: 8,
                    borderRadius: 4,
                    backgroundColor: kpi().trend >= 0 ? "#22a06b" : "#e05666",
                  }}
                />
                <Text style={{ flex: 1, fontSize: 12, fontWeight: "600", color: "#6f7b8d" }}>
                  {i18n.t(`kpi.${kpi().id}`)}
                </Text>
                <View
                  style={{
                    height: 22,
                    justifyContent: "center",
                    paddingHorizontal: 7,
                    borderRadius: 11,
                    backgroundColor: kpi().trend >= 0 ? "#edf8f2" : "#fff0f1",
                  }}
                >
                  <Text style={{ fontSize: 11, fontWeight: "700", color: kpi().trend >= 0 ? "#16835a" : "#c43d4d" }}>
                    {kpi().trend >= 0 ? "+" : ""}{i18n.formatPercent(kpi().trend / 100)}
                  </Text>
                </View>
              </View>
              <Text style={{ fontSize: 28, lineHeight: 34, fontWeight: "800", color: "#172033", letterSpacing: -0.8 }}>
                {kpi().id === "conversion" ? `${i18n.formatNumber(kpi().value)}%` : i18n.formatNumber(kpi().value)}
              </Text>
              <Text style={{ fontSize: 11, color: "#98a2b3" }}>{i18n.t("overview.vsLastPeriod")}</Text>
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
            padding: 16,
            borderWidth: 1,
            borderRadius: 12,
            borderColor: "#dde6f1",
            backgroundColor: "#ffffff",
            boxShadow: "0 6px 18px rgba(31, 45, 61, 0.055)",
          }}
        >
          <View style={{ flexDirection: "row", alignItems: "center" }}>
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={{ fontSize: 14, fontWeight: "700", color: "#25324a" }}>{i18n.t("overview.revenueChart")}</Text>
              <Text style={{ fontSize: 11, color: "#98a2b3" }}>{i18n.t("overview.revenueChartHint")}</Text>
            </View>
            <View style={{ height: 24, justifyContent: "center", paddingHorizontal: 8, borderRadius: 12, backgroundColor: "#edf4fd" }}>
              <Text style={{ fontSize: 11, fontWeight: "700", color: "#1d5fa8" }}>{i18n.t("overview.last7Days")}</Text>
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
            style={{ flex: 1, minHeight: 210, backgroundColor: "#ffffff" }}
          >
            <PlotAxis
              placement="bottom"
              tickValues={[0, 1, 2, 3, 4, 5, 6]}
              format={(value) => {
                const label = store.chart()[value]?.label ?? "";
                return weekdayLabels[label] ?? label;
              }}
            />
            <PlotAxis placement="left" ticks={5} />
            <Bar value="revenue" cornerRadii={5} class="fill-chart-1" />
          </Plot>
        </View>

        <View
          style={{
            width: 280,
            gap: 6,
            padding: 16,
            borderWidth: 1,
            borderRadius: 12,
            borderColor: "#dde6f1",
            backgroundColor: "#ffffff",
            boxShadow: "0 6px 18px rgba(31, 45, 61, 0.055)",
          }}
        >
          <View style={{ flexDirection: "row", alignItems: "center", marginBottom: 4 }}>
            <Text style={{ flex: 1, fontSize: 14, fontWeight: "700", color: "#25324a" }}>{i18n.t("overview.activity")}</Text>
            <Text style={{ fontSize: 11, color: "#98a2b3" }}>{i18n.t("overview.today")}</Text>
          </View>
          <Each of={store.activity()} key={(item) => item.id}>
            {(item) => (
              <View
                style={{
                  minHeight: 58,
                  flexDirection: "row",
                  alignItems: "center",
                  gap: 10,
                  borderBottomWidth: 1,
                  borderColor: "#edf1f5",
                }}
              >
                <View style={{ width: 34, height: 34, borderRadius: 17, alignItems: "center", justifyContent: "center", backgroundColor: "#edf4fd" }}>
                  <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: "#1d6fd8" }} />
                </View>
                <View style={{ flex: 1, gap: 3 }}>
                  <Text style={{ fontSize: 12, fontWeight: "700", color: "#344158" }}>{item().orderId}</Text>
                  <Text style={{ fontSize: 11, color: "#7b8798" }}>{i18n.t(item().description)}</Text>
                </View>
              </View>
            )}
          </Each>
        </View>
      </View>
    </View>
  );
}

