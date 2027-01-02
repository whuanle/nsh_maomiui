import type { PlotCategory } from "./analysis";
import type { Measurement } from "./series";

export interface ValueDatum extends PlotCategory {
  value: Measurement;
  color?: string;
}

export interface HistogramOptions {
  bins?: number;
  domain?: readonly [number, number];
}
export interface HistogramBin extends PlotCategory {
  from: number;
  to: number;
  count: number;
  fraction: number;
}

const finite = (v: Measurement): v is number => v != null && Number.isFinite(v);
const display = (v: number) => String(Number(v.toPrecision(7)));

/** Equal-width bins are left inclusive, with the last bin closed at both ends. */
export function histogramBins(data: readonly Measurement[], options: HistogramOptions = {}): HistogramBin[] {
  const samples = data.filter(finite);
  if (options.bins !== undefined && (!Number.isSafeInteger(options.bins) || options.bins < 1 || options.bins > 1024))
    throw new RangeError("Expected 1–1024 histogram bins");
  let lo = Infinity, hi = -Infinity;
  if (options.domain) {
    [lo, hi] = options.domain;
    if (!finite(lo) || !finite(hi) || hi <= lo) throw new RangeError("Expected an increasing histogram domain");
  } else {
    if (!samples.length) return [];
    for (const n of samples) { lo = Math.min(lo, n); hi = Math.max(hi, n); }
    if (lo === hi) { lo -= .5; hi += .5; }
  }
  if (!samples.length) return [];
  const count = options.bins ?? Math.min(64, 1 + Math.floor(Math.log2(Math.max(1, samples.length))));
  const step = (hi - lo) / count;
  if (!finite(step) || step <= 0 || lo + step === lo) throw new RangeError("Unrepresentable histogram interval");
  const bins = Array.from({ length: count }, (_, i) => {
    const from = lo + step * i, to = i === count - 1 ? hi : lo + step * (i + 1);
    return { key: String(from), label: display(from) + "–" + display(to), from, to, count: 0, fraction: 0 };
  });
  let total = 0;
  for (const sample of samples) {
    if (sample < lo || sample > hi) continue;
    // Decimal boundaries such as 0.3 / 0.1 may be a few ulps below the intended integer.
    const index = (sample - lo) / step;
    const nearest = Math.round(index);
    const stable = Math.abs(nearest - index) <= Number.EPSILON * 4 * Math.max(1, index) ? nearest : index;
    const i = Math.min(count - 1, Math.floor(stable));
    bins[i].count++;
    total++;
  }
  for (const bin of bins) bin.fraction = bin.count / (total || 1);
  return bins;
}

export interface WaterfallDatum extends PlotCategory {
  /** A total displays the running balance from zero without adding another observation. */
  total?: boolean;
  value?: Measurement;
}
export function waterfallSteps(data: readonly WaterfallDatum[]) {
  let balance = 0;
  return data.map(row => {
    const from = row.total ? 0 : balance;
    const missing = !row.total && !finite(row.value);
    if (!row.total && finite(row.value)) balance += row.value;
    return { ...row, from, to: balance, missing };
  });
}

/** Gaussian kernel density sampled on a regular grid, with a finite fallback for constant samples. */
export function violinDensity(samples: readonly Measurement[], bandwidth?: number) {
  const valid = samples.filter(finite);
  if (!valid.length) return [];
  if (bandwidth !== undefined && (!finite(bandwidth) || bandwidth <= 0))
    throw new RangeError("Expected positive bandwidth");
  let lo = Infinity, hi = -Infinity, mean = 0, m2 = 0;
  valid.forEach((v, i) => {
    lo = Math.min(lo, v); hi = Math.max(hi, v);
    const delta = v - mean;
    mean += delta / (i + 1);
    m2 += delta * (v - mean);
  });
  const deviation = Math.sqrt(m2 / Math.max(1, valid.length - 1));
  const h = bandwidth ?? (1.06 * deviation * valid.length ** -.2 || Math.max(.1, Math.abs(mean) * .03));
  const factor = 1 / (valid.length * h * Math.sqrt(2 * Math.PI));
  return Array.from({ length: 65 }, (_, i) => {
    const value = lo - h * 3 + (hi - lo + 6 * h) * i / 64;
    let sum = 0;
    for (const x of valid) sum += Math.exp(-.5 * ((value - x) / h) ** 2);
    return { value, density: sum * factor };
  });
}

/** Return the distance whose circle intersection has the requested area. */
export function vennDistance(a: number, b: number, common: number) {
  if (![a, b, common].every(finite) || common < 0 || common > Math.min(a, b))
    throw new RangeError("Intersection must lie between zero and the smaller set size");
  const r = Math.sqrt(a / Math.PI), s = Math.sqrt(b / Math.PI);
  let lo = Math.abs(r - s), hi = r + s;
  if (common === 0) return hi;
  if (common === Math.min(a, b)) return lo;
  const segment = (radius: number, x: number) => {
    const angle = Math.acos(Math.max(-1, Math.min(1, x / radius)));
    return radius * radius * (angle - Math.sin(angle) * Math.cos(angle));
  };
  for (let i = 0; i < 48; i++) {
    const d = (lo + hi) / 2, x = (d * d + r * r - s * s) / (2 * d);
    if (segment(r, x) + segment(s, d - x) > common) lo = d;
    else hi = d;
  }
  return (lo + hi) / 2;
}

/** Pairwise intersections include the triple intersection. Bits 1, 2, 4 identify A, B, C. */
export function vennRegions(a: number, b: number, c: number, ab: number, ac: number, bc: number, abc: number) {
  const input = [a,b,c,ab,ac,bc,abc];
  if (input.some(n => !Number.isFinite(n) || n < 0)) throw new RangeError("Invalid set size");
  const values = [a-ab-ac+abc, b-ab-bc+abc, ab-abc, c-ac-bc+abc, ac-abc, bc-abc, abc];
  return values.map((n,i) => {
    if (n < -Number.EPSILON * Math.max(...input) * 4 || !Number.isFinite(n))
      throw new RangeError("Intersections are inconsistent with the set sizes");
    return { mask: i + 1, value: Math.max(0, n) };
  });
}
