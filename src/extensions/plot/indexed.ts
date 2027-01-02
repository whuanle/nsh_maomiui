import type { Measurement, PlotRange, PlotSummary } from "./series";

/** All ranges are inclusive, zero-based sample offsets. */
export interface SeriesStats extends PlotSummary {
  minIndex: number | null;
  maxIndex: number | null;
}
export interface SeriesVertex { index: number; value: number; breakBefore: boolean }
export interface SeriesIndex {
  readonly length: number;
  readonly byteLength: number;
  valueAt(index: number): number | null;
  summary(range?: PlotRange): SeriesStats;
  sample(columns: number, range?: PlotRange): SeriesVertex[];
}

/**
 * Immutable snapshot for evenly spaced samples. The tree stores aggregate
 * values per 64-sample block. Partial blocks inspect the original readings.
 * Gaps get a run id only when needed, so zooming cannot bridge a missing run.
 */
export function createSeriesIndex(input: ArrayLike<Measurement>): SeriesIndex {
  const n = input.length, block = 64;
  if (!Number.isSafeInteger(n) || n < 0 || n > 0x7fffffff) throw new RangeError("Invalid series length");
  let base = 1;
  while (base * block < n) base *= 2;
  const values = new Float64Array(n);
  const low = new Int32Array(2 * base).fill(-1), high = new Int32Array(2 * base).fill(-1);
  const count = new Uint32Array(2 * base), sum = new Float64Array(2 * base);
  let runs: Uint32Array | undefined, run = 0;
  function minimum(a: number, b: number) {
    if (a < 0 || b < 0) return Math.max(a,b);
    return values[a] === values[b] ? Math.min(a,b) : values[a] < values[b] ? a : b;
  }
  function maximum(a: number, b: number) {
    if (a < 0 || b < 0) return Math.max(a,b);
    return values[a] === values[b] ? Math.min(a,b) : values[a] > values[b] ? a : b;
  }
  for (let i = 0; i < n; i++) {
    const value = input[i];
    if (value == null || !Number.isFinite(value)) {
      values[i] = NaN;
      if (i && Number.isFinite(values[i-1])) { runs ??= new Uint32Array(n); run++; }
      continue;
    }
    if (runs) runs[i] = run;
    values[i] = value;
    const b = base + Math.floor(i / block);
    low[b] = minimum(low[b], i); high[b] = maximum(high[b], i);
    count[b]++; sum[b] += value;
  }
  for (let b = base - 1; b > 0; b--) {
    const l = b*2, r = l+1;
    low[b] = minimum(low[l], low[r]); high[b] = maximum(high[l], high[r]);
    count[b] = count[l] + count[r]; sum[b] = sum[l] + sum[r];
  }
  function bounds(range?: PlotRange) {
    if (!range) return [0,n];
    const {from,to} = range;
    if (!(Number.isFinite(from) && Number.isFinite(to) && to >= from)) throw new RangeError("Invalid series range");
    const start = Math.max(0,Math.min(n,Math.ceil(from)));
    return [start, Math.max(start,Math.min(n,Math.floor(to)+1))];
  }
  function collect(start: number, end: number) {
    let min = -1, max = -1, size = 0, total = 0;
    function add(i: number) {
      if (!Number.isFinite(values[i])) return;
      min = minimum(min,i); max = maximum(max,i); size++; total += values[i];
    }
    function merge(i: number) {
      min = minimum(min,low[i]); max = maximum(max,high[i]);
      size += count[i]; total += sum[i];
    }
    while (start < end && start % block) add(start++);
    while (start < end && end % block) add(--end);
    let l = base + start / block, r = base + end / block;
    while (l < r) {
      if (l % 2) merge(l++);
      if (r % 2) merge(--r);
      l /= 2; r /= 2;
    }
    return { min, max, size, total };
  }
  return {
    length: n,
    byteLength: values.byteLength + low.byteLength + high.byteLength + count.byteLength + sum.byteLength + (runs?.byteLength ?? 0),
    valueAt(i) { return Number.isFinite(values[i]) ? values[i] : null; },
    summary(range) {
      const [start,end] = bounds(range);
      const { min,max,size,total } = collect(start,end);
      return { count:size, missing:end-start-size, sum:total, mean:size ? total / size : null,
        min:size ? values[min] : null, max:size ? values[max] : null,
        minIndex:size ? min : null, maxIndex:size ? max : null };
    },
    sample(columns, range) {
      if (!Number.isSafeInteger(columns) || columns < 1) throw new RangeError("Invalid column count");
      const [start,end] = bounds(range), length = end-start;
      const vertices: SeriesVertex[] = [];
      let previous = -1;
      function retain(i: number) {
        if (i <= previous || !Number.isFinite(values[i])) return;
        vertices.push({ index:i, value:values[i], breakBefore:!!runs && previous >= 0 && runs[i] !== runs[previous] });
        previous = i;
      }
      if (length <= 4 * columns) {
        for (let i=start; i<end; i++) retain(i);
      } else {
        for (let j=0; j<columns; j++) {
          const lo = start + Math.floor(length * j / columns);
          const hi = start + Math.floor(length * (j+1) / columns);
          const { min,max } = collect(lo,hi);
          if (min < 0) continue;
          retain(lo); retain(Math.min(min,max)); retain(Math.max(min,max)); retain(hi-1);
        }
      }
      return vertices;
    },
  };
}

/** Clamp and center a requested sample window without changing its size at the edges. */
export function seriesWindow(length: number, span = length, center = (length-1)/2): PlotRange | null {
  if (!Number.isSafeInteger(length) || length < 0 || !Number.isFinite(center) || !Number.isFinite(span))
    throw new RangeError("Invalid series window");
  if (!length) return null;
  const size = Math.max(1, Math.min(length, Math.round(span)));
  const from = Math.max(0, Math.min(length-size, Math.round(center-(size-1)/2)));
  return { from, to:from+size-1 };
}
