import { computed, signal } from "nsh";
import { sampleDays, summarize, type BusinessDay } from "./businessSample";

export type AnalyticsPeriod = "7d" | "30d" | "90d";
const periods = {
  "7d": { length: 7, step: 1 },
  "30d": { length: 30, step: 5 },
  "90d": { length: 90, step: 15 },
};

export interface AnalyticsRow {
  label: string;
  revenue: number;
  visitors: number;
  conversion: number;
}

export function createAnalyticsStore(days: () => readonly BusinessDay[] = sampleDays) {
  const period = signal<AnalyticsPeriod>("30d");
  const selected = computed(() => days().slice(-periods[period()].length));
  const totals = computed(() => summarize(selected()));
  const rows = computed(() => {
    const { step } = periods[period()];
    const values = selected();
    const result: AnalyticsRow[] = [];
    for (let i = 0; i < values.length; i += step) {
      const group = values.slice(i, i + step);
      const first = group[0].date.slice(5);
      const last = group[group.length - 1].date.slice(5);
      const { revenue, visitors, conversion } = summarize(group);
      result.push({ label: first === last ? first : `${first} – ${last}`, revenue, visitors, conversion });
    }
    return result;
  });

  return {
    period,
    rows,
    totalRevenue: () => totals().revenue,
    totalVisitors: () => totals().visitors,
    averageConversion: () => totals().conversion,
    setPeriod(nextPeriod: AnalyticsPeriod) {
      period.set(nextPeriod);
    },
  };
}
