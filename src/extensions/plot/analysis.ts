import type { Measurement } from "./series";

export interface PlotCategory { key: string; label: string }
export interface PlotInterval { from: string; to: string }
export type PlotCoordinate = readonly [number, number];

export interface ComboDatum extends PlotCategory {
  /** Epoch milliseconds when xScale is time. */
  time?: number;
  values: Readonly<Record<string, Measurement>>;
}
export interface ComboSeries extends PlotCategory {
  kind: "line" | "bar" | "area";
  axis?: "left" | "right";
  /** Only series of the same kind, stack and axis accumulate. */
  stack?: string;
  color?: string;
  unit?: string;
  /** Line series only. Step after holds the previous value until the next sample. */
  curve?: "linear" | "stepAfter" | "stepBefore";
  connectNulls?: boolean;
  dashed?: boolean;
}

export function isReading(n: Measurement): n is number {
  return n != null && Number.isFinite(n);
}

/** Normalize strictly increasing times with half a minimum interval on either edge. */
export function plotTimePositions(rows: readonly { time?: number }[]) {
  if (!rows.length) return [];
  let gap = Infinity;
  for (let i = 0; i < rows.length; i++) {
    if (!isReading(rows[i].time) || (i && rows[i].time! <= rows[i - 1].time!))
      throw new RangeError("Time positions require finite, strictly increasing timestamps");
    if (i) gap = Math.min(gap, rows[i].time! - rows[i - 1].time!);
  }
  if (rows.length === 1) return [.5];
  const start = rows[0].time!, span = rows[rows.length - 1].time! - start + gap;
  return rows.map(row => (row.time! - start + gap / 2) / span);
}

/** Group stacks independently per sign, axis and kind. Filtering precedes normalization. */
export function comboLayout(rows: readonly ComboDatum[], series: readonly ComboSeries[], hidden: readonly string[] = [],
  options: { percent?: boolean; logarithmic?: boolean } = {}) {
  const slots = new Map<string, number>();
  const active = series.flatMap((item, index) => {
    if (hidden.includes(item.key)) return [];
    const axis = item.axis ?? "left";
    if (options.logarithmic && axis === "left" && item.kind !== "line")
      throw new RangeError("A log axis requires line series on the left axis");
    const stack = item.kind !== "line" && item.stack ? axis + ":" + item.kind + ":" + item.stack : null;
    let slot = -1;
    if (item.kind === "bar") {
      const group = stack ?? axis + ":key:" + item.key;
      if (!slots.has(group)) slots.set(group, slots.size);
      slot = slots.get(group)!;
    }
    return [{ item, index, axis, slot, stack }];
  });
  const domain = { left: [options.logarithmic ? Infinity : 0, 0], right: [0, 0] };
  const points = rows.map(row => {
    const sums = new Map<string, number>(), totals = new Map<string, number>();
    if (options.percent) for (const { item, stack } of active) {
      const n = row.values[item.key];
      if (!stack || !isReading(n)) continue;
      const id = stack + (n < 0 ? "-" : "+");
      totals.set(id, (totals.get(id) ?? 0) + Math.abs(n));
    }
    return active.map(({ item, axis, stack }) => {
      const raw = row.values[item.key];
      if (!isReading(raw) || (options.logarithmic && axis === "left" && raw <= 0)) return null;
      const id = stack && stack + (raw < 0 ? "-" : "+");
      const value = id && options.percent ? raw / (totals.get(id) || 1) * 100 : raw;
      const start = id ? sums.get(id) ?? 0 : 0;
      const sum = start + value;
      const end = options.percent && id && Math.abs(Math.abs(sum)-100) < 1e-10 ? Math.sign(sum)*100 : sum;
      if (id) sums.set(id, end);
      domain[axis][0] = Math.min(domain[axis][0], end);
      domain[axis][1] = Math.max(domain[axis][1], end);
      return { start, end, value };
    });
  });
  if (domain.left[0] === Infinity) domain.left = [1, 10];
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

/** Zoom, reset or pan by one category. Keys stay valid when the input is replaced. */
export function plotWindow(rows: readonly PlotCategory[], interval: PlotInterval | null | undefined,
  action: "in" | "out" | "left" | "right" | "reset" | "current" = "current") {
  const n = rows.length;
  if (!n || action === "reset" || (!interval && action === "current")) return { start: 0, end: n, interval: null };
  let start = rows.findIndex(r => r.key === interval?.from);
  let end = rows.findIndex(r => r.key === interval?.to) + 1;
  if (start < 0 || end <= start) { start = 0; end = n; }
  const len = end - start;
  const next = action === "in" ? Math.min(n, Math.max(2,Math.ceil(len/2))) : action === "out" ? Math.min(n,len*2) : len;
  const delta = action === "left" ? -1 : action === "right" ? 1 : Math.floor((len-next)/2);
  start = Math.max(0, Math.min(n-next, start + delta));
  end = start+next;
  return { start, end, interval: next === n ? null : categoryInterval(rows, start, end-1) };
}

/**
 * Keep first, minimum, maximum and last readings in each horizontal pixel.
 * A -1 starts a new run. Missing values never introduce a fictitious segment.
 * Result indices always refer to original rows, including on irregular time axes.
 */
export function lineIndices(count: number, value: (index: number) => number | null | undefined,
  pixels: number, positions?: readonly number[], connectNulls = false): number[] {
  if (!Number.isFinite(pixels) || pixels <= 0) throw new RangeError("Invalid display width");
  const indices: number[] = [];
  let first = -1, last = -1, min = 0, max = 0, bucket = -1;
  function flush() {
    if (first < 0) return;
    indices.push(first);
    const a = Math.min(min, max), b = Math.max(min, max);
    if (a !== first && a !== last) indices.push(a);
    if (b !== a && b !== first && b !== last) indices.push(b);
    if (last !== first) indices.push(last);
    first = -1;
  }
  for (let i = 0; i < count; i++) {
    const v = value(i);
    if (!isReading(v)) {
      if (!connectNulls && first >= 0) { flush(); indices.push(-1); }
      continue;
    }
    const x = Math.floor((positions?.[i] ?? (i + .5) / count) * pixels);
    if (x !== bucket) flush();
    bucket = x;
    if (first < 0) first = min = max = i;
    else if (v < value(min)!) min = i;
    else if (v > value(max)!) max = i;
    last = i;
  }
  flush();
  if (indices[indices.length - 1] === -1) indices.pop();
  return indices;
}

/** Category cells meet halfway between adjacent samples, including irregular times. */
export function brushBounds(count: number, from: number, to: number, positions?: readonly number[]) {
  const a = Math.min(from, to), b = Math.max(from, to);
  if (a < 0 || b >= count) return null;
  if (!positions) return [a / count, (b + 1) / count] as const;
  return [a ? (positions[a - 1] + positions[a]) / 2 : 0,
    b + 1 < count ? (positions[b] + positions[b + 1]) / 2 : 1] as const;
}

/**
 * Group projected points around their first member. Probe adjacent cells too,
 * so a cell boundary cannot split close points. Input order breaks ties.
 */
export function clusterPoints(points: readonly { x: number; y: number }[], radius: number) {
  if (!Number.isFinite(radius) || radius <= 0) throw new RangeError("Invalid cluster radius");
  const bins = new Map<string, number[]>();
  const groups: number[][] = [];
  points.forEach(({ x, y }, i) => {
    if (!Number.isFinite(x) || !Number.isFinite(y)) return;
    const col = Math.floor(x / radius), row = Math.floor(y / radius);
    let best = -1, distance = radius;
    for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) {
      const candidates = bins.get((col + dx) + "/" + (row + dy));
      if (!candidates) continue;
      for (const g of candidates) {
        const anchor = points[groups[g][0]];
        const d = Math.hypot(x - anchor.x, y - anchor.y);
        if (d < distance || (d === distance && (best < 0 || g < best))) { best = g; distance = d; }
      }
    }
    if (best >= 0) groups[best].push(i);
    else {
      const key = col + "/" + row;
      if (!bins.has(key)) bins.set(key, []);
      bins.get(key)!.push(groups.length);
      groups.push([i]);
    }
  });
  return groups;
}
