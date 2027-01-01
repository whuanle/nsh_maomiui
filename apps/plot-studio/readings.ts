import { batch, computed, signal } from "nsh";
import { groupSummary, relativeChange, type PlotInterval } from "maomi-ui-plot";

// Daily meter totals, June 2026 in UTC+8. June 1–7 is the comparison week for June 8–14.
const sites = [
  { name: "东区 · 装配", load: 420, peakShare: 55 },
  { name: "西区 · 加工", load: 340, peakShare: 62 },
  { name: "南区 · 仓储", load: 220, peakShare: 35 },
  { name: "北区 · 办公", load: 140, peakShare: 67 },
];
const demand = [86, 94, 93, 114, 104, 78, 60, 101, 94, 119, 106, 117, 79, 59, 92, 114, 105, 130, 92, 75, 62];
const date = (day: number) => "06/" + String(day).padStart(2, "0");
export const tariff = { peak: 110, valley: 42 }; // cents per kWh
const readings = demand.flatMap((percent, index) => sites.map(({ name, load, peakShare }, site) => {
  const kwh = Math.round(load * percent / 100) + (index * 23 + site * 17) % 45;
  const peak = Math.round(kwh * (peakShare + (index * 7 + site * 3) % 17 - 8) / 100);
  const valley = kwh - peak;
  return { day: index + 1, site: name, kwh, peak, valley, cents: peak * tariff.peak + valley * tariff.valley };
}));
type Reading = typeof readings[number];

function total(rows: Reading[]) {
  const sum = (field: "peak" | "valley" | "cents") => rows.reduce((n, r) => n + r[field], 0);
  const peak = sum("peak"), valley = sum("valley");
  return { peak, valley, kwh: peak + valley, cents: sum("cents") };
}

export function change(current: number, previous: number) {
  const difference = relativeChange(current, previous);
  return difference == null ? "—" : (difference > 0 ? "+" : "") + (100 * difference).toFixed(1) + "%";
}

export function energyReport() {
  const week = signal("15");
  const site = signal("");
  const selection = signal<PlotInterval | null>(null);
  const costs = signal(false);
  const shift = signal(20);
  const dates = computed(() => Array.from({ length: 7 }, (_, i) => Number(week()) + i));
  const days = computed(() => {
    const range = selection();
    return dates().filter(d => !range || (date(d) >= range.from && date(d) <= range.to));
  });
  const period = () => days().length === 1 ? date(days()[0]) : date(days()[0]) + " – " + date(days().at(-1)!);
  const rows = (days: number[], area: string, offset = 0) =>
    readings.filter(r => days.includes(r.day + offset) && (!area || r.site === area));
  const records = computed(() => rows(days(), site()));
  const current = computed(() => total(records()));
  const previous = computed(() => total(rows(days(), site(), 7)));
  const daily = computed(() => dates().map(day => {
    const now = total(rows([day], site()));
    const before = total(rows([day], site(), 7));
    return { key: date(day), label: date(day), values: costs() ? {
      peak: now.peak * tariff.peak / 100, valley: now.valley * tariff.valley / 100, previous: before.cents / 100,
    } : { peak: now.peak, valley: now.valley, previous: before.kwh } };
  }));
  // The ranking keeps all sites visible as drill-down targets when just one site is selected.
  const ranking = computed(() => [...groupSummary(rows(days(), ""), row => row.site, row => costs() ? row.cents : row.kwh)]
    .map(([name, stats]) => ({ name, value: stats.sum })).sort((a, b) => b.value - a.value));
  const peakDay = computed(() => [...groupSummary(records(), row => row.day, row => row.kwh)]
    .sort((a, b) => b[1].sum - a[1].sum)[0]);
  const shifted = computed(() => Math.round(current().peak * shift() / 100));
  const saved = computed(() => shifted() * (tariff.peak - tariff.valley));
  function changeWeek(next: string) {
    batch(() => { selection.set(null); week.set(next); });
  }
  function selectDate(day: string) { selection.set({ from: day, to: day }); }
  function clear() { batch(() => { selection.set(null); site.set(""); }); }
  return { week, site, dates, selection, costs, shift, period, records, current, previous, daily, ranking,
    peakDay, shifted, saved, changeWeek, selectDate, clear, date };
}

export type EnergyReport = ReturnType<typeof energyReport>;
