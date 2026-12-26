import { computed, Text, View } from "nsh";
import type { DataTableColumn } from "nsh/base";
import { KpiCard, PageHeader, StatusBadge, TablePanel } from "../application/Workbench";
import { DataTable, EmptyState } from "../framework/composites";
import { useI18n } from "../framework/i18n";
import { typography, useTheme } from "../framework/theme";

export interface PerformanceReport {
  environment: {
    utc: string; base: string; nsh: string; cpu: string; viewport: string; windowRows: number;
  };
  runs: readonly {
    variant: "native" | "framework";
    rows: number;
    metrics: { readyMs: number; indexMs: number; firstPageMs: number; sortIndexMs: number };
    scrollP95MaxMs: number;
    peakMB: number;
    afterUnmountMB: number;
  }[];
}

export function PerformancePage(props: { report?: PerformanceReport | null }) {
  const i18n = useI18n();
  const theme = useTheme();
  return (
    <View testID="performance-page" style={{ flex: 1, gap: 12, padding: theme.metrics.gutter, backgroundColor: theme.tokens.canvas }}>
      <PageHeader title={i18n.t("performance.title")} />
      {props.report?.runs.length
        ? <Results report={props.report} />
        : <EmptyState testID="performance-empty" title={i18n.t("performance.empty")} description={i18n.t("performance.emptyHint")} />}
    </View>
  );
}

function Results(props: { report: PerformanceReport }) {
  const i18n = useI18n();
  const theme = useTheme();
  const env = () => props.report.environment;
  const columns = computed(() => {
    const column = (key: string, width: number): DataTableColumn => ({
      key, title: i18n.t(`performance.${key}`), width, grow: 1, align: key === "variant" ? "start" : "end",
    });
    return [
      column("variant", 98), column("rows", 96), column("index", 88), column("window", 96),
      column("ready", 96), column("sort", 96), column("p95", 104), column("peak", 90), column("after", 112),
    ];
  });
  const rows = computed(() => props.report.runs.map((run) => [
    i18n.t(`performance.${run.variant}`), i18n.formatNumber(run.rows),
    ...[run.metrics.indexMs, run.metrics.firstPageMs, run.metrics.readyMs, run.metrics.sortIndexMs,
      run.scrollP95MaxMs, run.peakMB, run.afterUnmountMB].map((value) => i18n.formatNumber(value, { maximumFractionDigits: 3 })),
  ]));

  return (
    <View style={{ flex: 1, gap: 12 }}>
      <View style={{ flexDirection: "row", gap: 12 }}>
        <KpiCard testID="performance-date" label={i18n.t("performance.date")} value={env().utc.slice(0, 10)} />
        <KpiCard testID="performance-viewport" label={i18n.t("performance.viewport")} value={env().viewport} />
        <KpiCard testID="performance-window" label={i18n.t("performance.windowRows")}
          value={i18n.t("performance.limit", { rows: i18n.formatNumber(env().windowRows) })} />
      </View>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
        <Text style={{ flex: 1, ...typography.subtitle, fontWeight: "600", color: theme.tokens.text }}>{i18n.t("performance.results")}</Text>
        <StatusBadge label={i18n.t("performance.single")} />
      </View>
      <TablePanel>
        <DataTable testID="performance-table" columns={columns()} rows={rows()}
          accessibilityLabel={i18n.t("performance.results")}
          style={{ height: theme.metrics.row.medium * (1 + Math.min(6, rows().length)) + 2 }}
        />
      </TablePanel>
      <View style={{
        gap: 6, padding: theme.metrics.panel, borderWidth: 1, borderRadius: 8,
        borderColor: theme.tokens.border, backgroundColor: theme.tokens.base,
      }}>
        <Text style={{ ...typography.subtitle, fontWeight: "600", color: theme.tokens.text }}>{i18n.t("performance.method")}</Text>
        <Text style={{ ...typography.body, color: theme.tokens.textSecondary }}>{i18n.t("performance.readyHint")}</Text>
        <Text style={{ ...typography.body, color: theme.tokens.textSecondary }}>{i18n.t("performance.sortHint")}</Text>
        <Text style={{ ...typography.body, color: theme.tokens.textSecondary }}>{i18n.t("performance.p95Hint")}</Text>
        <Text style={{ ...typography.caption, color: theme.tokens.textSecondary }}>
          {i18n.t("performance.source", { cpu: env().cpu, version: env().nsh, base: env().base })}
        </Text>
      </View>
    </View>
  );
}
