import { computed, signal, Text, View } from "nsh";
import type { DataTableColumn, DataTableSelection } from "nsh/base";
import { CommandBar, KpiCard, PageHeader, StatusBadge, TablePanel } from "../application/Workbench";
import { RevenueChart } from "../application/RevenueChart";
import { typography, useTheme } from "../framework/theme";
import { useI18n } from "../framework/i18n";
import { Select } from "../framework/controls";
import { DataTable } from "../framework/composites";
import { createAnalyticsStore, type AnalyticsPeriod } from "../stores/analyticsStore";

export interface AnalyticsPageProps {
  store?: ReturnType<typeof createAnalyticsStore>;
}

export function AnalyticsPage(props: AnalyticsPageProps = {}) {
  const i18n = useI18n();
  const theme = useTheme();
  const store = props.store ?? createAnalyticsStore();
  const selection = signal<DataTableSelection | null>(null);
  const columns = computed((): DataTableColumn[] => [
    { key: "label", title: i18n.t("analytics.period"), width: 180, grow: 1, fixed: true },
    { key: "revenue", title: i18n.t("analytics.revenue"), width: 140, grow: 1, align: "end" },
    { key: "visitors", title: i18n.t("analytics.visitors"), width: 140, grow: 1, align: "end" },
    { key: "conversion", title: i18n.t("analytics.conversion"), width: 140, grow: 1, align: "end" },
  ]);
  const percent = (value: number) => i18n.formatPercent(value / 100, { maximumFractionDigits: 2 });
  const tableRows = computed(() => store.rows().map((row) => [
    row.label, i18n.formatNumber(row.revenue), i18n.formatNumber(row.visitors), percent(row.conversion),
  ]));
  const periodLabel = (period: AnalyticsPeriod) => i18n.t(`analytics.period${period}`);
  const periodItems = computed(() => (["7d", "30d", "90d"] as const).map((value) => ({ value, title: periodLabel(value) })));

  return (
    <View testID="analytics-page" style={{ flex: 1, gap: 12, padding: theme.metrics.gutter, backgroundColor: theme.tokens.canvas }}>
      <PageHeader title={i18n.t("analytics.title")} subtitle={i18n.t("analytics.subtitle")}>
        <CommandBar label={i18n.t("analytics.title")}>
          <Select<AnalyticsPeriod>
            value={store.period()}
            onChange={(value) => {
              if (value && value !== store.period()) {
                selection.set(null);
                store.setPeriod(value);
              }
            }}
            items={periodItems()}
            accessibilityLabel={i18n.t("analytics.period")}
            testID="analytics-period"
          />
        </CommandBar>
      </PageHeader>

      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 12 }}>
        <KpiCard testID="analytics-revenue-kpi" label={i18n.t("analytics.revenue")} value={i18n.formatNumber(store.totalRevenue())} />
        <KpiCard testID="analytics-visitors-kpi" label={i18n.t("analytics.visitors")} value={i18n.formatNumber(store.totalVisitors())} />
        <KpiCard testID="analytics-conversion-kpi" label={i18n.t("analytics.conversion")} value={percent(store.averageConversion())} />
      </View>

      <View style={{
        flex: 1, minHeight: 165, padding: theme.metrics.paddingX.medium, borderWidth: 1,
        borderRadius: 8, backgroundColor: theme.tokens.base, borderColor: theme.tokens.border,
      }}>
        <View style={{ flexDirection: "row", alignItems: "center" }}>
          <Text style={{ flex: 1, ...typography.subtitle, fontWeight: "600", color: theme.tokens.text }}>{i18n.t("analytics.revenueTrend")}</Text>
          <StatusBadge label={i18n.t(`analytics.group${store.period()}`)} />
        </View>
        <RevenueChart testID="analytics-revenue-chart" points={store.rows()} period={periodLabel(store.period())} />
      </View>

      <TablePanel>
        <DataTable
          testID="analytics-data-table"
          style={{ height: theme.metrics.row.medium * (1 + store.rows().length) + 2 }}
          columns={columns()}
          rows={tableRows()}
          selection={selection()}
          onSelectionChange={(value) => selection.set(value)}
          accessibilityLabel={i18n.t("analytics.tableLabel")}
        />
      </TablePanel>
    </View>
  );
}
