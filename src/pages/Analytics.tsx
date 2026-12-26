import { Text, token, View } from "nsh";
import { DataTable, type DataTableColumn } from "nsh/base";
import { Line, Plot, PlotAxis } from "nsh/base/plot";
import { dataTableStyles, typography, useTheme } from "../framework/theme";
import { useI18n } from "../framework/i18n";
import { Select } from "../framework/controls";
import { createAnalyticsStore, type AnalyticsPeriod } from "../stores/analyticsStore";

export interface AnalyticsPageProps {
  store?: ReturnType<typeof createAnalyticsStore>;
}

const fallbackStore = createAnalyticsStore();

export function AnalyticsPage(props: AnalyticsPageProps = {}) {
  const i18n = useI18n();
  const theme = useTheme();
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
    <View testID="analytics-page" style={{ flex: 1, gap: 12, padding: theme.metrics.gutter, backgroundColor: theme.tokens.canvas }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
        <Text style={{ flex: 1, ...typography.heading, fontWeight: "600", color: theme.tokens.text }}>{i18n.t("analytics.title")}</Text>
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
        <View testID="analytics-revenue-kpi" style={{ minWidth: 180, flex: 1, gap: 4, padding: theme.metrics.panel, backgroundColor: theme.tokens.base, borderWidth: 1, borderRadius: 8, borderColor: token("border") }}>
          <Text style={{ ...typography.caption, color: token("muted-foreground") }}>{i18n.t("analytics.revenue")}</Text>
          <Text style={{ ...typography.heading, fontWeight: "700", color: theme.tokens.text }}>{i18n.formatNumber(store.totalRevenue())}</Text>
        </View>
        <View testID="analytics-visitors-kpi" style={{ minWidth: 180, flex: 1, gap: 4, padding: theme.metrics.panel, backgroundColor: theme.tokens.base, borderWidth: 1, borderRadius: 8, borderColor: token("border") }}>
          <Text style={{ ...typography.caption, color: token("muted-foreground") }}>{i18n.t("analytics.visitors")}</Text>
          <Text style={{ ...typography.heading, fontWeight: "700", color: theme.tokens.text }}>{i18n.formatNumber(store.totalVisitors())}</Text>
        </View>
        <View testID="analytics-conversion-kpi" style={{ minWidth: 180, flex: 1, gap: 4, padding: theme.metrics.panel, backgroundColor: theme.tokens.base, borderWidth: 1, borderRadius: 8, borderColor: token("border") }}>
          <Text style={{ ...typography.caption, color: token("muted-foreground") }}>{i18n.t("analytics.conversion")}</Text>
          <Text style={{ ...typography.heading, fontWeight: "700", color: theme.tokens.text }}>{i18n.formatPercent(store.averageConversion() / 100)}</Text>
        </View>
      </View>

      <View style={{ height: 240, gap: 8 }}>
        <Text style={{ ...typography.subtitle, fontWeight: "600", color: theme.tokens.text }}>{i18n.t("analytics.revenueTrend")}</Text>
        <Plot
          testID="analytics-revenue-chart"
          data={[...store.rows()]}
          x="label"
          y="revenue"
          xScale={{ type: "point" }}
          yScale={{ type: "linear" }}
          accessibilityLabel={i18n.t("analytics.revenueTrend")}
          tooltipPlacement="top"
          style={{ flex: 1, minHeight: 160, marginLeft: 40, marginRight: 8, marginTop: 8, marginBottom: 28, backgroundColor: theme.tokens.base }}
        >
          <PlotAxis placement="bottom" labelStyle={{ ...typography.caption, color: theme.tokens.textSecondary, paddingTop: 8 }} format={(value, index) => store.rows()[index]?.label ?? ""} />
          <PlotAxis placement="left" ticks={5} labelStyle={{ ...typography.caption, color: theme.tokens.textSecondary, paddingRight: 8 }} />
          <Line y="revenue" dot curve="natural" class="stroke-primary" />
        </Plot>
      </View>

      <DataTable
        testID="analytics-data-table"
        style={{ flex: 1, minHeight: 260 }}
        columns={columns}
        data={store.rows().map((row) => [row.label, i18n.formatNumber(row.revenue), i18n.formatNumber(row.visitors), i18n.formatPercent(row.conversion / 100)])}
        rowCount={store.rows().length}
        styles={dataTableStyles()}
        headerHeight={theme.metrics.row.medium}
        rowHeight={theme.metrics.row.medium}
        rowSelectable
        accessibilityLabel={i18n.t("analytics.tableLabel")}
      />
    </View>
  );
}
