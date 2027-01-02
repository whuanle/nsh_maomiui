import { computed, signal, token, type CanvasSize } from "nsh";
import { defineStyledComponent, useI18n } from "maomi-ui";
import { Area, Bar, Line, Plot } from "./marks";
import { axes, categoryAt, clamp, Interactive, line, paint, point, short, text,
  type BaseChartProps, type CategoryPlotProps, type LinkedPlotProps, type Pen } from "./frame";
import { boxSummary, isReading, type PlotCategory } from "./analysis";
import { histogramBins, violinDensity, waterfallSteps,
  type HistogramOptions, type ValueDatum, type WaterfallDatum } from "./statistics";
import type { Measurement } from "./series";

function bar(cx: Pen, left: number, a: number, width: number, b: number, fill: string) {
  cx.fillStyle = fill;
  cx.fillRect(left, Math.min(a, b), Math.max(.5, width), Math.abs(a - b));
}

export interface HistogramPlotProps extends CategoryPlotProps, HistogramOptions {
  data: readonly Measurement[];
  frequency?: "count" | "percent";
  color?: string;
}

export const HistogramPlot = defineStyledComponent<HistogramPlotProps>("plot.Histogram", [], props => {
  const bins = computed(() => histogramBins(props.data, props));
  const values = computed(() => bins().map(b => props.frequency === "percent" ? b.fraction * 100 : b.count));
  return <Interactive control={props} rows={bins()}
    pick={(p, box) => categoryAt(p, box, bins().length)}
    describe={i => {
      const bin = bins()[i];
      return "[" + short(bin.from) + ", " + short(bin.to) + (i === bins().length - 1 ? "]" : ")")
        + " · " + bin.count + " · " + +(bin.fraction * 100).toFixed(2) + "%";
    }}
    draw={(cx, box, index, brush) => {
      const max = Math.max(1, ...values());
      const { x, y, slot, crosshair } = axes(cx, box, bins(), [0, max], null, index, brush, true, [], {
        integerTicks: props.frequency !== "percent",
        formatTick: n => short(n) + (props.frequency === "percent" ? "%" : ""),
      });
      values().forEach((n, i) => {
        bar(cx, x(i) - slot / 2, y(0), slot, y(n), index === i ? paint(1) : props.color ?? paint(0));
        line(cx, x(i) - slot / 2, y(0), x(i) - slot / 2, y(n), token("card"), .75);
      });
      crosshair(values()[index]);
    }} />;
});

export interface WaterfallPlotProps extends CategoryPlotProps {
  data: readonly WaterfallDatum[];
  connectors?: boolean;
  labels?: boolean;
  format?: (value: number) => string;
}
export const WaterfallPlot = defineStyledComponent<WaterfallPlotProps>("plot.Waterfall", [], props => {
  const steps = computed(() => waterfallSteps(props.data));
  const extent = computed(() => steps().reduce(([lo, hi], s) => [Math.min(lo, s.to), Math.max(hi, s.to)], [0, 0]));
  const fmt = (n: number) => props.format?.(n) ?? String(n);
  return <Interactive control={props} rows={steps()} pick={(p, size) => categoryAt(p, size, steps().length)}
    describe={i => {
      const s = steps()[i];
      return s.label + " · " + (s.missing ? "—" : s.total ? fmt(s.to) :
        fmt(s.from) + " → " + fmt(s.to) + " (" + (s.value! > 0 ? "+" : "") + fmt(s.value!) + ")");
    }} draw={(cx, size, index, brush) => {
      const { x, y, slot, crosshair, box } = axes(cx, size, steps(), extent(), null, index, brush);
      const w = Math.min(86, slot * .66);
      steps().forEach((s, i) => {
        if (i && props.connectors !== false) {
          const level = y(steps()[i - 1].to);
          cx.setLineDash([3, 2]);
          line(cx, x(i - 1) + w / 2, level, x(i) - w / 2, level, token("muted-foreground"));
          cx.setLineDash([]);
        }
        if (s.missing) return;
        const color = paint(s.total ? 0 : s.to >= s.from ? 1 : 4);
        if (s.to === s.from) line(cx, x(i) - w / 2, y(s.to), x(i) + w / 2, y(s.to), color, 2);
        else bar(cx, x(i) - w / 2, y(s.from), w, y(s.to), color);
      });
      crosshair(steps()[index]?.to);
      if (props.labels !== false && slot >= 42) steps().forEach((s, i) => {
        if (s.missing) return;
        const n = s.total ? s.to : s.value!;
        const label = (!s.total && i > 0 && n > 0 ? "+" : "") + fmt(n);
        cx.font = "11px sans-serif";
        const w = Math.min(slot - 5, cx.measureText(label).width + 10);
        const top = Math.min(y(s.from), y(s.to));
        const pos = top > box.top+16 ? top-11 : top+11;
        cx.fillStyle = token("card"); cx.beginPath(); cx.roundRect(x(i)-w/2, pos-8, w, 16, 4); cx.fill();
        text(cx, label, x(i), pos, w-4, "center", token("foreground"));
      });
    }} />;
});

export interface ViolinDatum extends PlotCategory { samples: readonly Measurement[] }
export interface ViolinPlotProps extends CategoryPlotProps {
  data: readonly ViolinDatum[];
  bandwidth?: number;
  showQuartiles?: boolean;
}
export const ViolinPlot = defineStyledComponent<ViolinPlotProps>("plot.Violin", [], props => {
  const i18n = useI18n();
  const rows = computed(() => props.data.map(row => {
    const curve = violinDensity(row.samples, props.bandwidth);
    return { ...row, curve, peak: Math.max(...curve.map(p => p.density)), stats: boxSummary(row.samples) };
  }).filter(row => !!row.stats));
  const domain = computed(() => rows().reduce(([a,b], r) =>
    [Math.min(a, r.curve[0].value), Math.max(b, r.curve[r.curve.length - 1].value)], [Infinity, -Infinity]));
  return <Interactive control={props} rows={rows()} pick={(p, box) => categoryAt(p, box, rows().length)}
    describe={i => rows()[i].label + (i18n.locale().startsWith("zh") ? " · 中位数 " : " · Median ") + short(rows()[i].stats!.median)}
    draw={(cx, size, index, brush) => {
      const { x, y, slot, crosshair } = axes(cx, size, rows(), domain(), null, index, brush);
      rows().forEach(({ curve, peak, stats }, i) => {
        const w = Math.min(64, slot * .4) / peak;
        cx.beginPath();
        curve.forEach((p, j) => j ? cx.lineTo(x(i) + w * p.density, y(p.value)) : cx.moveTo(x(i), y(p.value)));
        for (let j = curve.length - 1; j >= 0; j--) cx.lineTo(x(i) - w * curve[j].density, y(curve[j].value));
        cx.closePath(); cx.fillStyle = paint(i); cx.globalAlpha = i === index ? .72 : .32;
        cx.fill(); cx.globalAlpha = 1; cx.lineWidth = 1.5; cx.strokeStyle = paint(i); cx.stroke();
        if (props.showQuartiles !== false) {
          line(cx, x(i), y(stats!.q1), x(i), y(stats!.q3), token("foreground"), 4);
          point(cx, x(i), y(stats!.median), 3, token("card"));
        }
      });
      crosshair(rows()[index]?.stats?.median);
    }} />;
});

function laneAt(y: number, box: CanvasSize, count: number) {
  return clamp(Math.floor(y * count / box.height), 0, count - 1);
}
function lane(cx: Pen, box: CanvasSize, rows: readonly PlotCategory[], i: number, active: number) {
  const step = box.height / rows.length, y = step * (i + .5);
  const left = Math.min(96, box.width * .23), width = Math.max(1, box.width - left - 10);
  if (i === active) {
    cx.fillStyle = token("muted");
    cx.fillRect(0, step * i, box.width, step);
  }
  if (i % Math.ceil(15 / step) === 0) text(cx, rows[i].label, left - 9, y, left - 12, "right", token("foreground"));
  return { left, width, y, h: Math.min(34, step * .68) };
}

export interface BidirectionalDatum extends PlotCategory { left: Measurement; right: Measurement }
export interface BidirectionalBarPlotProps extends LinkedPlotProps {
  data: readonly BidirectionalDatum[];
  labels: readonly [string, string];
  colors?: readonly [string, string];
}
const magnitude = (v: Measurement): v is number => isReading(v) && v >= 0;
export const BidirectionalBarPlot = defineStyledComponent<BidirectionalBarPlotProps>("plot.BidirectionalBar", [], props => {
  const max = computed(() => props.data.reduce((sum, row) => Math.max(sum,
    magnitude(row.left) ? row.left! : 0, magnitude(row.right) ? row.right! : 0), 0) || 1);
  return <Interactive control={props} rows={props.data} pick={(p, b) => laneAt(p.y, b, props.data.length)}
    describe={i => [props.data[i].label, ...[props.data[i].left, props.data[i].right].map((v,j) =>
      props.labels[j] + " " + (magnitude(v) ? short(v!) : "—"))].join(" · ")}
    draw={(cx, size, index) => {
      props.data.forEach((row, i) => {
        const { left, y, width, h } = lane(cx, size, props.data, i, index);
        const center = left + width / 2;
        [row.left, row.right].forEach((v, j) => {
          if (!magnitude(v)) return;
          const w = v! / max() * Math.max(1, width / 2 - 34);
          const start = center + (j ? 1 : -w - 1);
          if (w > 0) bar(cx, start, y - h / 2, w, y + h / 2, props.colors?.[j] ?? paint(j));
          if (h >= 11) text(cx, short(v!), j ? start + w + 4 : start - 4, y, 30, j ? "left" : "right");
        });
      });
    }} />;
});

export interface BulletDatum extends ValueDatum {
  target: number;
  thresholds?: readonly number[];
}
export interface BulletPlotProps extends LinkedPlotProps {
  data: readonly BulletDatum[];
  max?: number;
  format?: (n: number) => string;
}
export const BulletPlot = defineStyledComponent<BulletPlotProps>("plot.Bullet", [], props => {
  const i18n = useI18n();
  const fmt = (n: number) => props.format?.(n) ?? short(n);
  const max = computed(() => isReading(props.max) && props.max > 0 ? props.max :
    props.data.reduce((v, row) => Math.max(v, ...[row.value, row.target, ...row.thresholds ?? []].filter(isReading)), 1));
  return <Interactive control={props} rows={props.data} pick={(p, b) => laneAt(p.y, b, props.data.length)}
    describe={i => {
      const row = props.data[i];
      return row.label + " · " + (magnitude(row.value) ? fmt(row.value!) : "—")
        + (i18n.locale().startsWith("zh") ? " · 目标 " : " · Target ") + (magnitude(row.target) ? fmt(row.target) : "—");
    }} draw={(cx, size, index) => props.data.forEach((row, i) => {
      const { left, width, y, h } = lane(cx, size, props.data, i, index);
      const x = (v: number) => left + clamp(v / max(), 0, 1) * width;
      const bands = (row.thresholds ?? []).filter(t => t > 0 && t < max()).sort((a,b) => a - b);
      bands.push(max());
      let a = left;
      bands.forEach((t, j) => {
        cx.globalAlpha = .08 + .16 * j / Math.max(1, bands.length - 1);
        bar(cx, a, y - h / 2, x(t) - a, y + h / 2, token("foreground")); a = x(t);
      });
      cx.globalAlpha = 1;
      if (magnitude(row.value) && row.value) bar(cx, left, y - h / 4, x(row.value) - left, y + h / 4, row.color ?? paint(0));
      if (magnitude(row.target)) line(cx, x(row.target), y - h * .6, x(row.target), y + h * .6, token("foreground"), 2.5);
    })} />;
});

export interface FunnelPlotProps extends LinkedPlotProps {
  data: readonly ValueDatum[];
  conversion?: "first" | "previous";
}
export const FunnelPlot = defineStyledComponent<FunnelPlotProps>("plot.Funnel", [], props => {
  const max = computed(() => props.data.reduce((v, r) => magnitude(r.value) ? Math.max(v, r.value!) : v, 0) || 1);
  const width = (i: number) => {
    const n = props.data[i]?.value;
    return magnitude(n) ? n! / max() : 0;
  };
  function ratio(i: number) {
    const base = props.data[props.conversion === "previous" ? Math.max(0, i - 1) : 0].value;
    const n = props.data[i].value;
    return magnitude(n) && isReading(base) && base > 0 ? +(100 * n! / base).toFixed(1) + "%" : "—";
  }
  return <Interactive control={props} rows={props.data} pick={(p,b) => laneAt(p.y,b,props.data.length)}
    describe={i => props.data[i].label + " · " + (magnitude(props.data[i].value) ? short(props.data[i].value!) : "—") + " · " + ratio(i)}
    draw={(cx, box, index) => props.data.forEach((row, i) => {
      const { left, width: w, y } = lane(cx, box, props.data, i, index);
      const step = box.height / props.data.length;
      const center = left + (w - 48) / 2, half = Math.max(1, (w - 48) / 2);
      const a = width(i) * half;
      const b = i + 1 < props.data.length && magnitude(props.data[i+1].value) ? width(i+1) * half : a;
      const h = Math.max(.5, step / 2 - 1.5);
      if (a > 0) {
        cx.fillStyle = row.color ?? paint(i); cx.beginPath();
        cx.moveTo(center - a, y - h); cx.lineTo(center + a, y - h);
        cx.lineTo(center + b, y + h); cx.lineTo(center - b, y + h);
        cx.closePath(); cx.fill();
      }
      if (h > 7) {
        text(cx, ratio(i), left + w, y, 46, "right", token("foreground"));
        if (Math.min(a,b) > 24) {
          cx.fillStyle = token("card"); cx.beginPath(); cx.roundRect(center - 23, y - 9, 46, 18, 6); cx.fill();
          text(cx, short(row.value!), center, y, 42, "center", token("foreground"));
        }
      }
    })} />;
});

export interface TinyPlotProps extends BaseChartProps {
  data: readonly Measurement[];
  kind?: "line" | "area" | "column";
  domain?: readonly [number, number];
  onHoverChange?: (index: number | null) => void;
}
export const TinyPlot = defineStyledComponent<TinyPlotProps>("plot.Tiny", [], props => {
  const active = signal<number | null>(null);
  const data = computed(() => props.data.map(value => ({ value: isReading(value) ? value : NaN })));
  const read = () => {
    const n = props.data[active() ?? -1];
    return active() == null ? props.summary : (active()! + 1) + " · " + (isReading(n) ? short(n) : "—");
  };
  const column = () => props.kind === "column";
  return <Plot data={data()} testID={props.testID} class={props.class} classList={props.classList}
    summary={props.summary} style={{ height: Math.max(16, props.height ?? 48) }}
    xScale={column() ? { type: "band", paddingInner: .23 } : { type: "point" }}
    yScale={{ type: "linear", domain: props.domain ? [props.domain[0], props.domain[1]] : undefined }}
    accessibilityValue={{ text: read() }} onHoverChange={e => { active.set(e.index); props.onHoverChange?.(e.index); }}>
    {column() ? <Bar value="value" cornerRadii={2} class="fill-chart-1" /> : null}
    {props.kind === "area" ? <Area y1="value" curve="linear" class="fill-chart-1/20" /> : null}
    {!column() ? <Line y="value" curve="linear" class="stroke-chart-1 stroke-2" /> : null}
  </Plot>;
});
