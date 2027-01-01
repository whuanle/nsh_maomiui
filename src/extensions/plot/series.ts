/** Statistics always use the original values, never the reduced display series. */
export type Measurement = number | null | undefined;
export interface PlotSummary {
  count: number;
  missing: number;
  sum: number;
  min: number | null;
  max: number | null;
  mean: number | null;
}

function emptySummary(): PlotSummary {
  return { count: 0, missing: 0, sum: 0, min: null, max: null, mean: null };
}

function record(result: PlotSummary, value: Measurement) {
  if (value == null || !Number.isFinite(value)) {
    result.missing++;
    return;
  }
  result.count++;
  result.sum += value;
  result.min = result.min === null ? value : Math.min(value, result.min);
  result.max = result.max === null ? value : Math.max(value, result.max);
  result.mean = result.sum / result.count;
}

export function summarize(values: Iterable<Measurement>) {
  const result = emptySummary();
  for (const n of values) record(result, n);
  return result;
}

export function groupSummary<T, K>(rows: Iterable<T>, key: (row: T) => K, value: (row: T) => Measurement) {
  const groups = new Map<K, PlotSummary>();
  for (const row of rows) {
    const k = key(row);
    let stats = groups.get(k);
    if (!stats) groups.set(k, stats = emptySummary());
    record(stats, value(row));
  }
  return groups;
}

/** Half-open fixed-duration windows in epoch milliseconds. Anchor may precede the epoch. */
export function windowSummary(rows: Iterable<PlotSample>, interval: number, anchor = 0) {
  if (!Number.isFinite(interval) || interval <= 0 || !Number.isFinite(anchor)) throw new RangeError("Invalid interval");
  return groupSummary(rows, ({ time }) => {
    if (!Number.isFinite(time)) throw new RangeError("Invalid timestamp");
    return anchor + Math.floor((time - anchor) / interval) * interval;
  }, row => row.value);
}

/** Relative change as a fraction. Callers choose the aligned comparison period. */
export function relativeChange(current: Measurement, previous: Measurement): number | null {
  return current == null || !previous || !Number.isFinite(previous) || !Number.isFinite(current)
    ? null : (current - previous) / Math.abs(previous);
}

export function movingAverage(values: readonly Measurement[], size: number): (number | null)[] {
  if (!Number.isSafeInteger(size) || size < 1) throw new RangeError("Invalid window size");
  let count = 0, total = 0;
  return values.map((n, i) => {
    const old = values[i - size];
    if (old != null && Number.isFinite(old)) { count--; total -= old; }
    if (n != null && Number.isFinite(n)) { count++; total += n; }
    return count ? total / count : null;
  });
}

export function quantile(values: readonly Measurement[], fraction: number): number | null {
  if (!(fraction >= 0 && fraction <= 1)) throw new RangeError("Invalid quantile");
  const sorted = values.filter((n): n is number => n != null && Number.isFinite(n)).sort((a, b) => a - b);
  if (!sorted.length) return null;
  const pos = (sorted.length - 1) * fraction;
  const left = Math.floor(pos);
  return sorted[left] + (pos - left) * (sorted[Math.ceil(pos)] - sorted[left]);
}

export interface PlotSample {
  time: number;
  value: number;
  /** First real sample after an outage. Never draw a segment to its predecessor. */
  breakBefore?: boolean;
}

/** Split at explicit acquisition boundaries, never at decimation-induced time differences. */
export function splitPlotRuns(points: PlotSample[]): PlotSample[][] {
  const runs: PlotSample[][] = [];
  let start = 0;
  for (let i = 1; i < points.length; i++) {
    if (!points[i].breakBefore) continue;
    runs.push(points.slice(start, i));
    start = i;
  }
  if (points.length) runs.push(start ? points.slice(start) : points);
  return runs;
}

/** The closest retained sample, without extrapolating or crossing a missing interval. */
export function nearestPlotSample(points: readonly PlotSample[], time: number) {
  let lo = 0, hi = points.length;
  while (lo < hi) {
    const mid = Math.floor((lo + hi) / 2);
    if (points[mid].time < time) lo = mid + 1;
    else hi = mid;
  }
  const right = points[lo], left = points[lo - 1];
  if (right?.time === time) return right;
  if (!left || !right || right.breakBefore) return undefined;
  return time - left.time <= right.time - time ? left : right;
}
export interface PlotRange { from: number; to: number }
export interface SampleBufferOptions {
  capacity: number;
  lower?: number;
  upper?: number;
  /** A raw inter-sample interval above this threshold starts a new run. */
  maxInterval?: number;
  onAlarm?: (sample: PlotSample) => void;
}

/**
 * Monotonic, single-channel ring with no per-sample allocations on the numeric hot path.
 * One buffer per channel lets independent devices keep separate sampling clocks.
 */
export function createSampleBuffer(options: SampleBufferOptions) {
  const { capacity, lower = -Infinity, upper = Infinity, maxInterval = Infinity, onAlarm } = options;
  if (!Number.isSafeInteger(capacity) || capacity < 1 || !(maxInterval > 0) || !(lower <= upper)) throw new RangeError("Invalid buffer");
  const times = new Float64Array(capacity);
  const values = new Float64Array(capacity);
  // Allocate run ids only after the first break. Storing the id at every
  // retained sample preserves a gap even if decimation drops both its edges.
  let runs: Uint32Array | undefined;
  let run = 0;
  let head = 0, size = 0;
  const stats = { accepted: 0, invalid: 0, late: 0, duplicate: 0, evicted: 0, alarms: 0 };
  const index = (i: number) => (head + i) % capacity;
  const read = (i: number): PlotSample => ({ time: times[index(i)], value: values[index(i)] });
  function push(time: number, value: number, breakBefore = false) {
    if (!Number.isFinite(time) || !Number.isFinite(value)) { stats.invalid++; return false; }
    if (size) {
      const last = times[index(size - 1)];
      if (last === time) { stats.duplicate++; return false; }
      if (last > time) { stats.late++; return false; }
      if (breakBefore || time - last > maxInterval) {
        runs ??= new Uint32Array(capacity);
        run++;
      }
    }
    const slot = index(size);
    times[slot] = time;
    values[slot] = value;
    if (runs) runs[slot] = run;
    if (size < capacity) size++;
    else { head = index(1); stats.evicted++; }
    stats.accepted++;
    if (value < lower || value > upper) {
      stats.alarms++;
      onAlarm?.({ time, value });
    }
    return true;
  }

  function bound(time: number, inclusiveEnd: boolean) {
    let low = 0, high = size;
    while (low < high) {
      const mid = Math.floor((low + high) / 2);
      const t = times[index(mid)];
      if (t < time || (inclusiveEnd && t === time)) low = mid + 1;
      else high = mid;
    }
    return low;
  }
  function bounds(range?: PlotRange) {
    if (range && !(range.from <= range.to)) throw new RangeError("Invalid range");
    return range ? [bound(range.from, false), bound(range.to, true)] : [0, size];
  }

  /** Clip first, retain endpoints and each bucket's extrema in time order. */
  function sample(limit: number, range?: PlotRange): PlotSample[] {
    if (!Number.isSafeInteger(limit) || limit < 4) throw new RangeError("At least four display points required");
    const [start, end] = bounds(range);
    const count = end - start;
    let previous = start;
    function retain(i: number) {
      const point = read(i);
      if (runs && runs[index(i)] !== runs[index(previous)]) point.breakBefore = true;
      previous = i;
      return point;
    }
    if (count <= limit) return Array.from({ length: count }, (_, i) => retain(start + i));
    const points = [retain(start)];
    const buckets = Math.floor((limit - 2) / 2);
    let i = start + 1;
    // The buckets partition one continuous range. Advance a physical cursor
    // once per reading, even when the logical range crosses the ring boundary.
    // Only materialize the two winning samples, preserving the first tie.
    let slot = index(i);
    for (let b = 1; b <= buckets; b++) {
      const next = start + 1 + Math.floor((count - 2) * b / buckets);
      let min = i, max = i;
      let low = values[slot], high = low;
      if (++slot === capacity) slot = 0;
      for (i++; i < next; i++) {
        const n = values[slot];
        if (++slot === capacity) slot = 0;
        if (n < low) { low = n; min = i; }
        else if (n > high) { high = n; max = i; }
      }
      points.push(retain(Math.min(min, max)));
      if (min !== max) points.push(retain(Math.max(min, max)));
    }
    points.push(retain(end - 1));
    return points;
  }
  return {
    push, sample,
    get length() { return size; },
    get latest() { return size ? read(size - 1) : undefined; },
    get range(): PlotRange | undefined { return size ? { from: times[head], to: times[index(size - 1)] } : undefined; },
    get stats() { return { ...stats }; },
    append(batch: Iterable<PlotSample>) {
      let accepted = 0;
      for (const point of batch) if (push(point.time, point.value, point.breakBefore)) accepted++;
      return accepted;
    },
    summary(range?: PlotRange) {
      const [start, end] = bounds(range);
      const result = emptySummary();
      for (let i = start; i < end; i++) record(result, values[index(i)]);
      return result;
    },
    stale(now: number, maxAge: number) {
      return !size || now - times[index(size - 1)] > maxAge;
    },
  };
}

/** Shift a fixed span into the available data without silently stretching it. */
export function plotViewport(bounds: PlotRange, span: number, end = bounds.to): PlotRange {
  if (![bounds.from, bounds.to, span, end].every(Number.isFinite) || bounds.from > bounds.to || span <= 0)
    throw new RangeError("Invalid viewport");
  const to = Math.min(bounds.to, Math.max(bounds.from + span, end));
  return { from: Math.max(bounds.from, to - span), to };
}

/** A single pending paint. Ingestion and alarm dispatch remain independent. */
export function createPlotRefresh(draw: () => void, schedule = requestAnimationFrame, cancel = cancelAnimationFrame) {
  let frame: number | undefined;
  let disposed = false;
  let merged = 0;
  return {
    get merged() { return merged; },
    request() {
      if (disposed) return;
      if (frame !== undefined) { merged++; return; }
      frame = schedule(() => {
        frame = undefined;
        if (!disposed) draw();
      });
    },
    dispose() {
      disposed = true;
      if (frame !== undefined) cancel(frame);
      frame = undefined;
    },
  };
}
