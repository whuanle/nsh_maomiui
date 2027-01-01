import type { Measurement } from "./series";

export interface PlotCategory { key: string; label: string }
export interface PlotInterval { from: string; to: string }
export type PlotCoordinate = readonly [number, number];

export interface ComboDatum extends PlotCategory {
  values: Readonly<Record<string, Measurement>>;
}
export interface ComboSeries extends PlotCategory {
  kind: "line" | "bar";
  axis?: "left" | "right";
  /** Only bars with a shared, explicit stack and axis accumulate. */
  stack?: string;
  color?: string;
  unit?: string;
}

export function isReading(n: Measurement): n is number {
  return n != null && Number.isFinite(n);
}

/** Grouped or stacked bars, with independent baselines for each sign and axis. */
export function comboLayout(rows: readonly ComboDatum[], series: readonly ComboSeries[], hidden: readonly string[] = []) {
  const slots = new Map<string, number>();
  const active = series.flatMap((item, index) => {
    if (hidden.includes(item.key)) return [];
    const axis = item.axis ?? "left";
    let slot = -1;
    if (item.kind === "bar") {
      const group = axis + (item.stack ? "-stack-" + item.stack : "-key-" + item.key);
      if (!slots.has(group)) slots.set(group, slots.size);
      slot = slots.get(group)!;
    }
    return [{ item, index, axis, slot }];
  });
  const domain = { left: [0, 0], right: [0, 0] };
  const points = rows.map(row => {
    const sums = new Map<number, number>();
    return active.map(({ item, axis, slot }) => {
      const value = row.values[item.key];
      if (!isReading(value)) return null;
      const id = value < 0 ? -slot - 1 : slot;
      const start = slot === -1 ? 0 : sums.get(id) ?? 0;
      const end = start + value;
      if (slot !== -1) sums.set(id, end);
      domain[axis][0] = Math.min(domain[axis][0], end);
      domain[axis][1] = Math.max(domain[axis][1], end);
      return { start, end, value };
    });
  });
  return { points, active, domain, groups: slots.size };
}

export interface BoxValues {
  low: number; q1: number; median: number; q3: number; high: number;
  outliers?: readonly number[];
}

/** Linearly interpolated quartiles and whiskers at the outermost observations inside Tukey's fences. */
export function boxSummary(input: readonly Measurement[]): BoxValues | null {
  const values = input.filter(isReading).sort((a, b) => a - b);
  if (!values.length) return null;
  function q(p: number) {
    const t = (values.length - 1) * p;
    const i = Math.floor(t);
    return values[i] + (values[Math.ceil(t)] - values[i]) * (t - i);
  }
  const q1 = q(.25), q3 = q(.75), fence = (q3 - q1) * 1.5;
  const outer = (x: number) => x < q1 - fence || x > q3 + fence;
  const middle = values.filter(x => !outer(x));
  return { low: middle[0], q1, median: q(.5), q3, high: middle[middle.length - 1], outliers: values.filter(outer) };
}

/** Closed interval of categories; selection order follows the dataset even after a reverse drag. */
export function categoryInterval(rows: readonly PlotCategory[], a: number, b: number): PlotInterval | null {
  if (!rows[a] || !rows[b]) return null;
  return { from: rows[Math.min(a, b)].key, to: rows[Math.max(a, b)].key };
}

/** Point-in-polygon with even/odd rings (islands or cutouts) in local map coordinates. */
export function containsRegion(rings: readonly (readonly PlotCoordinate[])[], point: PlotCoordinate): boolean {
  let inside = false;
  const [x, y] = point;
  for (const ring of rings) {
    if (ring.length < 3) continue;
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const [ax, ay] = ring[i], [bx, by] = ring[j];
      if ((ay > y) !== (by > y) && x < ax + (y - ay) * (bx - ax) / (by - ay)) inside = !inside;
    }
  }
  return inside;
}

export type ComparisonPeriod = "day" | "week" | "month" | "year";
export interface CalendarOptions {
  period: ComparisonPeriod;
  /** Minutes east of UTC. A resolver handles changes in offset, including DST. */
  offsetMinutes?: number | ((epochMs: number) => number);
}
export interface CalendarChange {
  date: string;
  value: number | null;
  previousDate: string | null;
  previous: number | null;
  change: number | null;
}

/** Aggregate first by civil day. Never roll February 29 or a missing month-end into the next month. */
export function compareCalendar(rows: Iterable<{ time: number; value: Measurement }>, options: CalendarOptions): CalendarChange[] {
  const totals = new Map<string, number | null>();
  for (const { time, value } of rows) {
    const offset = typeof options.offsetMinutes === "function" ? options.offsetMinutes(time) : options.offsetMinutes ?? 0;
    if (!Number.isFinite(time) || !Number.isInteger(offset) || Math.abs(offset) > 14 * 60) throw new RangeError("Invalid time or UTC offset");
    const date = new Date(time + offset * 60_000).toISOString().slice(0, 10);
    if (!totals.has(date)) totals.set(date, null);
    if (isReading(value)) totals.set(date, (totals.get(date) ?? 0) + value);
  }
  return [...totals.keys()].sort().map(date => {
    const current = new Date(date + "T00:00:00.000Z");
    const day = current.getUTCDate();
    if (options.period === "year") current.setUTCFullYear(current.getUTCFullYear() - 1);
    else if (options.period === "month") current.setUTCMonth(current.getUTCMonth() - 1);
    else current.setUTCDate(day - (options.period === "week" ? 7 : 1));
    const missing = (options.period === "month" || options.period === "year") && current.getUTCDate() !== day;
    const previousDate = missing ? null : current.toISOString().slice(0, 10);
    const previous = previousDate === null ? null : totals.get(previousDate) ?? null;
    const value = totals.get(date)!;
    return { date, value, previousDate, previous,
      change: value == null || !previous ? null : (value - previous) / Math.abs(previous) };
  });
}
