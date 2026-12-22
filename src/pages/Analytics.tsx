import { Text, token, View } from "nsh";
import { DataTable, type DataTableColumn } from "nsh/base";
import { Line, Plot, PlotAxis } from "nsh/base/plot";
import { useI18n } from "../framework/i18n";
import { Select } from "../framework/controls";
import { createAnalyticsStore, type AnalyticsPeriod } from "../stores/analyticsStore";

export interface AnalyticsPageProps {
  store?: ReturnType<typeof createAnalyticsStore>;
}

const fallbackStore = createAnalyticsStore();

export function AnalyticsPage(props: AnalyticsPageProps = {}) {
  const i18n = useI18n();
  const store = props.store ?? fallbackStore;

  const columns: DataTableColumn[] = [
    { key: "label", title: i18n.t("analytics.period"), width: 180, fixed: true },
    { key: "revenue", title: i18n.t("analytics.revenue"), width: 140, align: "end" },
    { key: "visitors", title: i18n.t("analytics.visitors"), width: 140, align: "end" },
    { key: "conversion", title: i18n.t("analytics.conversion"), width: 140, align: "end" },
  ];

  const periodItems = [
    { value: "7d" as AnalyticsPeriod, title: i18n.t("analytics.period7d") },
    { value: "30d" as AnalyticsPeriod, title: i18n.t("analytics.period30d") },
    { value: "90d" as AnalyticsPeriod, title: i18n.t("analytics.period90d") },
  ];

  return (
    <View testID="analytics-page" style={{ flex: 1, gap: 12, padding: 16 }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
        <Text style={{ flex: 1, fontSize: 20, fontWeight: "600" }}>{i18n.t("analytics.title")}</Text>
        <Select
          value={store.period()}
          onChange={(value) => {
            if (value) store.setPeriod(value as AnalyticsPeriod);
          }}
          items={periodItems}
          accessibilityLabel={i18n.t("analytics.period")}
          testID="analytics-period"
        />
      </View>

      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
        <View testID="analytics-revenue-kpi" style={{ minWidth: 180, flex: 1, gap: 4, padding: 12, borderWidth: 1, borderRadius: 8, borderColor: token("border") }}>
          <Text style={{ fontSize: 12, color: token("muted-foreground") }}>{i18n.t("analytics.revenue")}</Text>
          <Text style={{ fontSize: 20, fontWeight: "700" }}>{i18n.formatNumber(store.totalRevenue())}</Text>
        </View>
        <View testID="analytics-visitors-kpi" style={{ minWidth: 180, flex: 1, gap: 4, padding: 12, borderWidth: 1, borderRadius: 8, borderColor: token("border") }}>
          <Text style={{ fontSize: 12, color: token("muted-foreground") }}>{i18n.t("analytics.visitors")}</Text>
          <Text style={{ fontSize: 20, fontWeight: "700" }}>{i18n.formatNumber(store.totalVisitors())}</Text>
        </View>
        <View testID="analytics-conversion-kpi" style={{ minWidth: 180, flex: 1, gap: 4, padding: 12, borderWidth: 1, borderRadius: 8, borderColor: token("border") }}>
          <Text style={{ fontSize: 12, color: token("muted-foreground") }}>{i18n.t("analytics.conversion")}</Text>
          <Text style={{ fontSize: 20, fontWeight: "700" }}>{i18n.formatPercent(store.averageConversion() / 100)}</Text>
        </View>
      </View>

      <View style={{ height: 240, gap: 8 }}>
        <Text style={{ fontSize: 14, fontWeight: "600" }}>{i18n.t("analytics.revenueTrend")}</Text>
        <Plot
          testID="analytics-revenue-chart"
          data={[...store.rows()]}
          x="label"
          y="revenue"
          xScale={{ type: "point" }}
          yScale={{ type: "linear" }}
          accessibilityLabel={i18n.t("analytics.revenueTrend")}
          tooltipPlacement="top"
          style={{ flex: 1, minHeight: 180 }}
        >
          <PlotAxis placement="bottom" format={(value, index) => store.rows()[index]?.label ?? ""} />
          <PlotAxis placement="left" ticks={5} />
          <Line y="revenue" dot curve="natural" class="stroke-primary" />
        </Plot>
      </View>

      <DataTable
        testID="analytics-data-table"
        style={{ flex: 1, minHeight: 260 }}
        columns={columns}
        data={store.rows().map((row) => [row.label, i18n.formatNumber(row.revenue), i18n.formatNumber(row.visitors), i18n.formatPercent(row.conversion / 100)])}
        rowCount={store.rows().length}
        rowHeight={32}
        rowSelectable
        accessibilityLabel={i18n.t("analytics.tableLabel")}
      />
    </View>
  );
}
