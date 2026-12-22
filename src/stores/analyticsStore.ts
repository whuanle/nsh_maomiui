import { computed, signal } from "nsh";

export type AnalyticsPeriod = "7d" | "30d" | "90d";

export interface AnalyticsRow {
  label: string;
  revenue: number;
  visitors: number;
  conversion: number;
}

export function createAnalyticsStore() {
  const period = signal<AnalyticsPeriod>("30d");
  const rows = signal<readonly AnalyticsRow[]>([
    { label: "Week 1", revenue: 420, visitors: 8120, conversion: 6.8 },
    { label: "Week 2", revenue: 486, visitors: 8480, conversion: 7.2 },
    { label: "Week 3", revenue: 532, visitors: 9010, conversion: 7.6 },
    { label: "Week 4", revenue: 614, visitors: 9340, conversion: 8.1 },
  ]);

  const totalRevenue = computed(() => rows().reduce((sum, row) => sum + row.revenue, 0));
  const totalVisitors = computed(() => rows().reduce((sum, row) => sum + row.visitors, 0));
  const averageConversion = computed(() => {
    const values = rows();
    return values.length === 0 ? 0 : values.reduce((sum, row) => sum + row.conversion, 0) / values.length;
  });

  return {
    period,
    rows,
    totalRevenue,
    totalVisitors,
    averageConversion,
    setPeriod(nextPeriod: AnalyticsPeriod) {
      period.set(nextPeriod);
    },
  };
}
