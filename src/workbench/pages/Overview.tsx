import { Text, View } from "nsh";
import { Button } from "../../framework/ui/controls/controls";
import { typography, useTheme } from "../../framework/ui/design/theme";
import { useI18n } from "../../framework/ui/design/i18n";
import { CommandBar, Inspector, KpiCard, PageHeader, StatusBadge, WorkbenchPage } from "../application/Workbench";
import { useLayoutWidth } from "../../framework/ui/layout/layout";
import { RevenueChart } from "../application/RevenueChart";
import { createOverviewStore } from "../stores/overviewStore";

export interface OverviewPageProps {
  store?: ReturnType<typeof createOverviewStore>;
}

export function OverviewPage(props: OverviewPageProps = {}) {
  const i18n = useI18n();
  const theme = useTheme();
  const store = props.store ?? createOverviewStore();
  const cards = useLayoutWidth();
  const cardBasis = () => cards.width() >= 4 * 180 + 3 * 12 ? 180 : Math.max(140, (cards.width() - 12) / 2);
  const panels = useLayoutWidth();
  const stacked = () => panels.width() < 420 + 12 + 280;

  return (
    <WorkbenchPage testID="overview-page">
      <PageHeader title={i18n.t("overview.title")} subtitle={i18n.t("overview.subtitle", { date: store.asOf() })}>
        <CommandBar label={i18n.t("overview.title")}>
          <Button
            testID="overview-refresh" label={i18n.t("overview.refresh")}
            appearance="secondary" loading={store.status() === "loading"}
            onPress={() => void store.refresh()}
          />
        </CommandBar>
      </PageHeader>

      <View onLayout={cards.onLayout} style={{ flexDirection: "row", flexWrap: "wrap", gap: 12 }}>
        <Each of={store.kpis()} key={(kpi) => kpi.id}>
          {(kpi) => (
            <KpiCard
              basis={cardBasis()}
              testID={`kpi-${kpi().id}`}
              label={i18n.t(`kpi.${kpi().id}`)}
              value={kpi().id === "conversion"
                ? i18n.formatPercent(kpi().value / 100, { maximumFractionDigits: 2 })
                : i18n.formatNumber(kpi().value)}
              change={i18n.formatPercent(kpi().trend / 100, { signDisplay: "exceptZero", maximumFractionDigits: 1 })}
              tone={(kpi().trend >= 0) !== (kpi().id === "latency") ? "success" : "danger"}
              caption={i18n.t("overview.vsLastPeriod")}
            />
          )}
        </Each>
      </View>

      <View onLayout={panels.onLayout} style={{ flexGrow: 1, flexDirection: stacked() ? "column" : "row", gap: 12 }}>
        <View style={{
          flex: 1, minWidth: 0, minHeight: 260, gap: 8, padding: theme.metrics.panel, borderWidth: 1,
          borderRadius: 8, borderColor: theme.tokens.border, backgroundColor: theme.tokens.base,
        }}>
          <View style={{ flexDirection: "row", alignItems: "center" }}>
            <Text style={{ flex: 1, ...typography.subtitle, fontWeight: "700", color: theme.tokens.text }}>{i18n.t("overview.revenueChart")}</Text>
            <StatusBadge label={i18n.t("overview.last7Days")} />
          </View>
          <RevenueChart testID="overview-revenue-chart" points={store.chart()} period={i18n.t("overview.last7Days")} bars />
        </View>

        <If when={store.activity().length > 0}>
          <Inspector testID="overview-activity" width={stacked() ? "100%" : 280} title={i18n.t("overview.activity")}>
            <Each of={store.activity()} key={(item) => item.id}>
              {(item) => (
                <View style={{
                  minHeight: theme.metrics.row.large + 24, flexDirection: "row", alignItems: "center", gap: 10,
                  borderBottomWidth: 1, borderColor: theme.tokens.border,
                }}>
                  <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: theme.tokens.accent }} />
                  <View style={{ flex: 1, gap: 3 }}>
                    <Text style={{ ...typography.body, fontWeight: "600", color: theme.tokens.text }}>{item().orderId}</Text>
                    <Text testID={`activity-status-${item().orderId}`} style={{ ...typography.caption, color: theme.tokens.textSecondary }}>
                      {i18n.t(item().description)}
                    </Text>
                  </View>
                  <Text style={{ ...typography.caption, color: theme.tokens.textSecondary }}>{item().occurredAt.slice(0, 10)}</Text>
                </View>
              )}
            </Each>
          </Inspector>
        </If>
      </View>
    </WorkbenchPage>
  );
}
