import { Canvas, cleanup, computed, createAnimatedValue, effect, keymap, signal, Text, token, View,
  type CanvasRenderingContext2D, type CanvasSize, type Point, type ViewRef } from "nsh";
import { defineStyledComponent, typography, useI18n, type TailwindProps } from "maomi-ui";
import { categoryInterval, comboLayout, containsRegion, isReading,
  type BoxValues, type ComboDatum, type ComboSeries, type PlotCategory, type PlotCoordinate, type PlotInterval } from "./analysis";

interface BaseChartProps extends TailwindProps {
  summary: string;
  testID?: string;
  height?: number;
}

export interface LinkedPlotProps extends BaseChartProps {
  selected?: string | null;
  onSelect?: (key: string) => void;
  /** Omit to keep a local cursor. Pass null for a controlled, currently hidden cursor. */
  cursor?: string | null;
  onCursorChange?: (key: string | null) => void;
}
export interface CategoryPlotProps extends LinkedPlotProps {
  interval?: PlotInterval | null;
  onBrush?: (interval: PlotInterval | null) => void;
}

type Pen = CanvasRenderingContext2D;
const colors = ["chart-1", "chart-2", "chart-3", "chart-4", "chart-5"] as const;
const paint = (i: number) => token(colors[i % colors.length]);
const clamp = (n: number, min: number, max: number) => Math.max(min, Math.min(max, n));
const short = (n: number) => Math.abs(n) >= 1000000 ? +(n / 1000000).toFixed(1) + "M"
  : Math.abs(n) >= 1000 ? +(n / 1000).toFixed(1) + "k" : String(+n.toFixed(3));
function text(cx: Pen, label: string, x: number, y: number, width: number, align: "center" | "left" | "right" = "center",
  color = token("muted-foreground"), font = "11px sans-serif") {
  if (width < 1) return;
  cx.font = font; cx.fillStyle = color; cx.textAlign = align; cx.textBaseline = "middle";
  cx.fillText(label, x, y, width);
}
function line(cx: Pen, x1: number, y1: number, x2: number, y2: number, color: string, width = 1) {
  cx.strokeStyle = color; cx.lineWidth = width;
  cx.beginPath(); cx.moveTo(x1, y1); cx.lineTo(x2, y2); cx.stroke();
}
function point(cx: Pen, x: number, y: number, radius: number, fill: string) {
  cx.fillStyle = fill; cx.beginPath(); cx.arc(x, y, radius, 0, 2 * Math.PI); cx.fill();
}
function chartHeight(value?: number) { return isReading(value) ? Math.max(128, value) : 208; }

interface InteractiveProps {
  control: CategoryPlotProps;
  rows: readonly PlotCategory[];
  describe(index: number): string;
  pick(point: Point, size: CanvasSize): number;
  draw(cx: Pen, size: CanvasSize, index: number, brush: PlotInterval | null): void;
}

/** Pointer, keyboard and owned/controlled state are shared by all categorical plots. */
function Interactive(props: InteractiveProps) {
  const i18n = useI18n();
  const local = signal<string | null>(null);
  const focused = signal(false);
  const dragging = signal<number | null>(null);
  const drag = createAnimatedValue(0);
  let size: CanvasSize = { width: 0, height: 0 };
  let host: ViewRef | undefined;
  let start = 0, startX = 0, revision = 0;
  let anchor: number | null = null;
  const indexOf = (key?: string | null) => props.rows.findIndex(row => row.key === key);
  const cursor = () => props.control.cursor === undefined ? local() : props.control.cursor;
  const current = () => indexOf(cursor() ?? props.control.selected);
  const value = computed(() => current() < 0 ? props.control.summary : props.describe(current()));
  function move(index: number) {
    const key = props.rows[index]?.key ?? null;
    if (key === cursor()) return;
    local.set(key);
    props.control.onCursorChange?.(key);
  }
  function select(index: number) {
    const key = props.rows[index]?.key;
    if (key !== undefined && key !== props.control.selected) props.control.onSelect?.(key);
  }
  function brush(next: PlotInterval | null) {
    if (props.control.interval?.from !== next?.from || props.control.interval?.to !== next?.to)
      props.control.onBrush?.(next);
  }
  const pick = (p: Point) => !size.width || !props.rows.length ? -1 : props.pick(p, size);
  function rangeAt(x: number) { return categoryInterval(props.rows, start, pick({ x, y: 0 })); }
  const preview = computed(() => dragging() === null ? props.control.interval ?? null : rangeAt(dragging()!));
  function step(key: string, extend = false) {
    const n = props.rows.length;
    if (!n) return;
    const i = current();
    if (key === "Escape") { anchor = null; move(-1); brush(null); return; }
    if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(key)) return;
    const next = key === "Home" ? 0 : key === "End" ? n - 1 :
      clamp(i + (key === "ArrowLeft" ? -1 : 1), 0, n - 1);
    if (!extend) anchor = null;
    else {
      anchor ??= Math.max(0, i);
      brush(categoryInterval(props.rows, anchor, next));
    }
    move(next);
  }
  effect(() => {
    if (!focused() || !props.rows.length) return;
    cleanup(keymap.bind({
      left: () => step("ArrowLeft"), right: () => step("ArrowRight"),
      home: () => step("Home"), end: () => step("End"),
      "shift+left": () => step("ArrowLeft", true), "shift+right": () => step("ArrowRight", true),
      ...(props.control.interval ? { escape: () => step("Escape") } : {}),
    }, { forFocus: true, when: "notEditing", repeat: true }));
  });
  cleanup(() => { revision++; });
  return (
    <View style={{ gap: 5 }}>
      <View testID={props.control.testID} ref={node => { host = node; }} class={props.control.class}
        classList={props.control.classList} accessible focusable={!!props.rows.length}
        role={props.control.onSelect ? "button" : "summary"} accessibilityLabel={props.control.summary}
        accessibilityValue={{ text: value() }}
        accessibilityHint={i18n.locale().startsWith("zh") ? "左右键读取各项，回车选择" : "Arrow keys browse items. Enter selects."}
        style={{ height: chartHeight(props.control.height), borderWidth: 1, borderRadius: 7,
          borderColor: focused() ? token("ring") : "transparent" }}
        onLayout={e => { size = e.bounds.size; }}
        onFocus={() => { focused.set(true); if (current() < 0) move(0); }}
        onBlur={() => { focused.set(false); anchor = null; move(-1); }}
        onMouseMove={e => {
          if (dragging() !== null) dragging.set(e.position.x);
          move(pick(e.position));
        }}
        onMouseLeave={() => { if (!focused()) move(-1); }}
        onPressDown={e => { startX = e.position.x; }}
        onPress={e => {
          if (e.clickCount !== 0) host?.focus();
          const index = e.clickCount === 0 ? Math.max(0, current()) : pick(e.position);
          move(index);
          select(index);
        }}
        pan={props.control.onBrush ? { x: drag } : undefined}
        onPanStart={() => {
          revision++;
          start = pick({ x: startX, y: 0 });
          dragging.set(startX);
        }}
        onPanEnd={async event => {
          drag.set(0);
          const id = revision;
          const bounds = await host?.measure();
          if (!host || id !== revision) return;
          dragging.set(null);
          if (event.cancelled || !props.control.onBrush) return;
          const x = bounds ? event.origin.x - bounds.pagePosition.x : startX;
          start = pick({ x, y: 0 });
          const end = x + event.translation.x;
          move(pick({ x: end, y: 0 }));
          brush(rangeAt(end));
        }}>
        {props.rows.length
          ? <Canvas accessibilityElementsHidden style={{ flex: 1, pointerEvents: "none" }}
              draw={(cx, box) => props.draw(cx, box, current(), preview())} />
          : <Text style={{ ...typography.body, color: token("muted-foreground"), margin: "auto" }}>{i18n.t("plot.empty")}</Text>}
      </View>
      <Text testID={props.control.testID && props.control.testID + "-readout"}
        style={{ ...typography.caption, color: token("foreground"), minHeight: 16 }}>{value()}</Text>
    </View>
  );
}

function bounds(size: CanvasSize, right: boolean) {
  const left = Math.min(43, size.width * .18), top = 12;
  const width = Math.max(1, size.width - left - (right ? left : 9));
  const height = Math.max(1, size.height - top - 27);
  return { left, top, width, height, bottom: top + height };
}
function categoryAt(p: Point, size: CanvasSize, count: number, dual = false) {
  const b = bounds(size, dual);
  return clamp(Math.floor((p.x - b.left) / b.width * count), 0, count - 1);
}
function scale(lo: number, hi: number) {
  if (!Number.isFinite(lo) || !Number.isFinite(hi)) return [0, 1];
  const pad = hi === lo ? Math.max(1, Math.abs(hi) * .05) : 0;
  const spacing = (hi - lo + 2 * pad) / 4;
  const power = Math.pow(10, Math.floor(Math.log10(spacing)));
  const step = (Math.ceil(spacing / power * 2) / 2) * power;
  return [Math.floor((lo - pad) / step) * step, Math.ceil((hi + pad) / step) * step];
}
function axes(cx: Pen, size: CanvasSize, rows: readonly PlotCategory[], extent: number[], secondary: number[] | null,
  index: number, brush: PlotInterval | null, primary = true, bands: readonly ComboBand[] = []) {
  const b = bounds(size, !!secondary), slot = b.width / rows.length;
  const x = (i: number) => b.left + (i + .5) * slot;
  const left = scale(extent[0], extent[1]);
  const right = secondary ? scale(secondary[0], secondary[1]) : left;
  function y(n: number, axis = "left") {
    const [min, max] = axis === "right" ? right : left;
    return b.bottom - (n - min) / (max - min) * b.height;
  }
  for (const { from, to, axis = "left", color } of bands) {
    if (!isReading(from) || !isReading(to) || from >= to || !(axis === "left" ? primary : secondary)) continue;
    const top = clamp(y(to, axis), b.top, b.bottom);
    const bottom = clamp(y(from, axis), b.top, b.bottom);
    if (bottom <= top) continue;
    cx.fillStyle = color; cx.globalAlpha = .12;
    cx.fillRect(b.left, top, b.width, bottom - top);
    cx.globalAlpha = 1;
  }
  for (let i = 0; i <= 4; i++) {
    const pos = b.bottom - b.height * i / 4;
    line(cx, b.left, pos, b.left + b.width, pos, token("border"));
    if (primary) text(cx, short(left[0] + (left[1] - left[0]) * i / 4), b.left - 5, pos, b.left - 6, "right");
    if (secondary) text(cx, short(right[0] + (right[1] - right[0]) * i / 4), b.left + b.width + 5,
      pos, b.left - 6, "left");
  }
  const skip = Math.max(1, Math.ceil(46 / slot));
  rows.forEach((row, i) => {
    if (i % skip === 0) text(cx, row.label, x(i), b.bottom + 15, Math.min(slot * skip - 2, 2 * (size.width - x(i))));
  });
  const from = rows.findIndex(row => row.key === brush?.from), to = rows.findIndex(row => row.key === brush?.to);
  if (from >= 0 && to >= 0) {
    cx.fillStyle = paint(0); cx.globalAlpha = .13;
    cx.fillRect(x(Math.min(from, to)) - slot / 2, b.top, (Math.abs(to - from) + 1) * slot, b.height);
    cx.globalAlpha = 1;
  }
  if (primary && left[0] < 0 && left[1] > 0) line(cx, b.left, y(0), b.left + b.width, y(0), token("muted-foreground"));
  function crosshair(value?: number, axis?: string) {
    if (index < 0) return;
    cx.setLineDash([3, 3]);
    line(cx, x(index), b.top, x(index), b.bottom, token("foreground"));
    if (value !== undefined) line(cx, b.left, y(value, axis), b.left + b.width, y(value, axis), token("foreground"));
    cx.setLineDash([]);
    if (value !== undefined) point(cx, x(index), y(value, axis), 4, token("foreground"));
  }
  return { x, y, slot, crosshair };
}

export interface ComboBand {
  from: number;
  to: number;
  axis?: "left" | "right";
  color: string;
}

export interface ComboPlotProps extends CategoryPlotProps {
  data: readonly ComboDatum[];
  series: readonly ComboSeries[];
  hidden?: readonly string[];
  /** A band is clipped to the visible axis and never changes its scale. */
  bands?: readonly ComboBand[];
}

export const ComboPlot = defineStyledComponent<ComboPlotProps>("plot.Combo", [], props => {
  const data = computed(() => comboLayout(props.data, props.series, props.hidden));
  const dual = () => data().active.some(s => s.axis === "right");
  const i18n = useI18n();
  function describe(i: number) {
    return [props.data[i].label, ...data().active.map(({ item }) => {
      const n = props.data[i].values[item.key];
      return item.label + " " + (isReading(n) ? i18n.formatNumber(n) + (item.unit ?? "") : "—");
    })].join(" · ");
  }
  return <Interactive control={props} rows={data().active.length ? props.data : []} describe={describe}
    pick={(p, s) => categoryAt(p, s, props.data.length, dual())} draw={(cx, box, index, brush) => {
      const { active, domain, groups, points } = data();
      const { x, y, slot, crosshair } = axes(cx, box, props.data, domain.left, dual() ? domain.right : null,
        index, brush, active.some(s => s.axis === "left"), props.bands);
      const width = slot * .7 / Math.max(1, groups);
      for (const kind of ["bar", "line"]) active.forEach(({ item, index: palette, axis, slot: group }, column) => {
        if (item.kind !== kind) return;
        const color = item.color ?? paint(palette);
        points.forEach((rows, i) => {
          const value = rows[column];
          if (!value) return;
          const end = y(value.end, axis);
          if (kind === "bar") {
            const start = y(value.start, axis);
            cx.fillStyle = color;
            cx.fillRect(x(i) - slot * .35 + group * width + .5, Math.min(start, end),
              Math.max(.5, width - 1), Math.abs(start - end));
          } else {
            const prev = points[i - 1]?.[column];
            if (prev) line(cx, x(i - 1), y(prev.end, axis), x(i), end, color, 2.4);
            point(cx, x(i), end, 4, token("card")); point(cx, x(i), end, 2.5, color);
          }
        });
      });
      const last = points[index]?.findLastIndex(p => p !== null) ?? -1;
      crosshair(points[index]?.[last]?.end, active[last]?.axis);
    }} />;
});

export interface CandleDatum extends PlotCategory { low: number; high: number; open: number; close: number }
export interface BoxDatum extends PlotCategory, BoxValues {}
export interface CandlestickPlotProps extends CategoryPlotProps { data: readonly CandleDatum[] }
export interface BoxPlotProps extends CategoryPlotProps { data: readonly BoxDatum[] }

function valid(row: CandleDatum | BoxDatum) {
  const values = "open" in row ? [row.low, Math.min(row.open, row.close), Math.max(row.open, row.close), row.high]
    : [row.low, row.q1, row.median, row.q3, row.high];
  return values.every((value, i) => isReading(value) && (!i || value >= values[i - 1]));
}

function Distribution(props: CandlestickPlotProps | BoxPlotProps) {
  const i18n = useI18n();
  const extent = computed(() => {
    let min = Infinity, max = -Infinity;
    for (const row of props.data) {
      if (!valid(row)) continue;
      min = Math.min(min, row.low); max = Math.max(max, row.high);
      if ("median" in row) for (const n of row.outliers ?? []) {
        if (isReading(n)) { min = Math.min(min, n); max = Math.max(max, n); }
      }
    }
    return [min, max];
  });
  function describe(i: number) {
    const row = props.data[i];
    if (!valid(row)) return row.label + " · —";
    const zh = i18n.locale().startsWith("zh");
    if ("open" in row) return row.label + (zh ? " · 开 " : " · O ") + row.open + (zh ? "  高 " : "  H ") + row.high
      + (zh ? "  低 " : "  L ") + row.low + (zh ? "  收 " : "  C ") + row.close;
    return row.label + " · " + [row.low, row.q1, row.median, row.q3, row.high].join(" / ")
      + (zh ? " · 离群 " : " · Outliers ") + (row.outliers?.filter(isReading).length ?? 0);
  }
  return <Interactive control={props} rows={props.data} describe={describe}
    pick={(p, size) => categoryAt(p, size, props.data.length)}
    draw={(cx, size, index, brush) => {
      const { x, y, slot, crosshair } = axes(cx, size, props.data, extent(), null, index, brush);
      const w = Math.min(40, slot * .54);
      props.data.forEach((row, i) => {
        if (!valid(row)) return;
        const candle = "open" in row;
        const color = candle ? row.close >= row.open ? paint(1) : paint(4) : paint(2);
        const a = y(candle ? row.open : row.q1), b = y(candle ? row.close : row.q3);
        line(cx, x(i), y(row.low), x(i), y(row.high), color, 1.5);
        cx.fillStyle = candle && row.close < row.open ? color : token("card");
        cx.fillRect(x(i) - w / 2, Math.min(a, b), w, Math.max(1, Math.abs(a - b)));
        cx.strokeStyle = color; cx.lineWidth = 2;
        cx.strokeRect(x(i) - w / 2, Math.min(a, b), w, Math.max(1, Math.abs(a - b)));
        if (!candle) {
          for (const n of [row.low, row.high]) line(cx, x(i) - w / 3, y(n), x(i) + w / 3, y(n), color, 1.5);
          line(cx, x(i) - w / 2, y(row.median), x(i) + w / 2, y(row.median), color, 2.5);
          for (const n of row.outliers ?? []) if (isReading(n)) point(cx, x(i), y(n), 3, paint(4));
        }
      });
      const active = props.data[index];
      crosshair(active && valid(active) ? "open" in active ? active.close : active.median : undefined);
    }} />;
}
export const BoxPlot = defineStyledComponent<BoxPlotProps>("plot.Box", [], props => Distribution(props));
export const CandlestickPlot = defineStyledComponent<CandlestickPlotProps>("plot.Candlestick", [], props => Distribution(props));

export interface GaugePlotProps extends BaseChartProps {
  value: number | null;
  min?: number;
  max?: number;
  target?: number;
  bands?: readonly { from: number; to: number; color: string }[];
  format?: (n: number) => string;
}
export const GaugePlot = defineStyledComponent<GaugePlotProps>("plot.Gauge", [], props => {
  const i18n = useI18n();
  const min = () => props.min ?? 0, max = () => props.max ?? 100;
  const reading = () => isReading(props.value) && isReading(min()) && isReading(max()) && max() > min() ? props.value : null;
  const display = () => reading() == null ? "—" : props.format?.(reading()!) ?? i18n.formatNumber(reading()!);
  return <View testID={props.testID} class={props.class} classList={props.classList} accessible role="summary"
    accessibilityLabel={props.summary} accessibilityValue={{ text: display() }} style={{ gap: 5 }}>
    <Canvas accessibilityElementsHidden style={{ height: chartHeight(props.height) }} draw={(cx, size) => {
      const x = size.width / 2, y = size.height * .68;
      const radius = Math.max(1, Math.min(x - 22, y - 18));
      const angle = (n: number) => Math.PI * (1 + clamp((n - min()) / (max() - min()), 0, 1));
      const arc = (a: number, b: number, color: string) => {
        cx.strokeStyle = color; cx.lineWidth = Math.max(4, radius * .12);
        cx.beginPath(); cx.arc(x, y, radius, a, b); cx.stroke();
      };
      arc(Math.PI, 2 * Math.PI, token("border"));
      if (!isReading(min()) || !isReading(max()) || max() <= min()) return;
      for (const band of props.bands ?? []) if (isReading(band.from) && isReading(band.to) && band.from < band.to)
        arc(angle(band.from), angle(band.to), band.color);
      function radial(t: number, from: number, to: number, color: string, width: number) {
        const dx = Math.cos(t) * radius, dy = Math.sin(t) * radius;
        line(cx, x + dx * from, y + dy * from, x + dx * to, y + dy * to, color, width);
      }
      for (let i = 0; i <= 10; i++) radial(Math.PI * (1 + i / 10), .81, .9, token("muted-foreground"), 1);
      if (isReading(props.target)) radial(angle(props.target), .77, 1.11, token("foreground"), 3);
      if (reading() !== null) {
        radial(angle(reading()!), 0, .75, paint(0), 3);
        point(cx, x, y, 5, paint(0));
      }
      text(cx, short(min()), x - radius, y + 15, 48); text(cx, short(max()), x + radius, y + 15, 48);
    }} />
    <Text testID={props.testID && props.testID + "-readout"} style={{ ...typography.subtitle, fontWeight: "700",
      textAlign: "center", color: token("foreground") }}>{display()}</Text>
  </View>;
});

export interface NetworkDatum extends PlotCategory { x?: number; y?: number; value?: number }
export interface NetworkEdge { from: string; to: string; weight?: number }
export interface NetworkPlotProps extends LinkedPlotProps {
  nodes: readonly NetworkDatum[];
  edges: readonly NetworkEdge[];
  directed?: boolean;
  describe?: (node: NetworkDatum) => string;
}
export const NetworkPlot = defineStyledComponent<NetworkPlotProps>("plot.Network", [], props => {
  const ids = computed(() => new Map(props.nodes.map((n, i) => [n.key, i])));
  const position = (index: number, box: CanvasSize) => {
    const node = props.nodes[index], angle = index * 2 * Math.PI / props.nodes.length - Math.PI / 2;
    const x = isReading(node.x) ? clamp(node.x, 0, 1) : (1 + Math.cos(angle)) / 2;
    const y = isReading(node.y) ? clamp(node.y, 0, 1) : (1 + Math.sin(angle)) / 2;
    return { x: 30 + Math.max(1, box.width - 60) * x, y: 17 + (box.height - 52) * y };
  };
  return <Interactive control={props} rows={props.nodes}
    describe={i => props.describe?.(props.nodes[i]) ?? props.nodes[i].label + " · " + (props.nodes[i].value ?? "—")}
    pick={(p, size) => {
      let hit = -1, distance = 24;
      props.nodes.forEach((_, i) => {
        const n = position(i, size), delta = Math.hypot(n.x - p.x, n.y - p.y);
        if (delta < distance) { distance = delta; hit = i; }
      });
      return hit;
    }}
    draw={(cx, box, index) => {
      const current = props.nodes[index]?.key;
      for (const edge of props.edges) {
        const a = ids().get(edge.from), b = ids().get(edge.to);
        if (a === undefined || b === undefined || a === b) continue;
        const start = position(a, box), end = position(b, box);
        const theta = Math.atan2(end.y - start.y, end.x - start.x);
        const color = current === edge.from || current === edge.to ? paint(0) : token("muted-foreground");
        cx.globalAlpha = current && current !== edge.from && current !== edge.to ? .22 : .85;
        const width = isReading(edge.weight) ? clamp(Math.sqrt(Math.max(0, edge.weight)), 1, 5) : 1.5;
        const x = end.x - 14 * Math.cos(theta), y = end.y - 14 * Math.sin(theta);
        line(cx, start.x, start.y, x, y, color, width);
        if (props.directed) for (const delta of [-.55, .55]) line(cx, x, y, x - 8 * Math.cos(theta + delta),
          y - 8 * Math.sin(theta + delta), color, 2);
      }
      cx.globalAlpha = 1;
      props.nodes.forEach((node, i) => {
        const p = position(i, box);
        if (index === i) point(cx, p.x, p.y, 16, token("foreground"));
        point(cx, p.x, p.y, 13, token("card"));
        point(cx, p.x, p.y, 10, paint(i));
        text(cx, node.label, p.x, p.y + 24, 60, "center", token("foreground"));
      });
    }} />;
});

export interface MapRegion extends PlotCategory {
  /** Longitude, latitude pairs. Multiple rings use the even-odd rule. */
  rings: readonly (readonly PlotCoordinate[])[];
  labelAt: PlotCoordinate;
  value: number | null;
}
export interface RegionMapProps extends LinkedPlotProps {
  regions: readonly MapRegion[];
  describe?: (region: MapRegion) => string;
  color?: (region: MapRegion) => string;
}

/** Local equirectangular projection with caller-supplied geography, no network access. */
export const RegionMap = defineStyledComponent<RegionMapProps>("plot.RegionMap", [], props => {
  const rows = computed(() => props.regions.filter(region => region.labelAt.every(isReading) && region.rings.length
    && region.rings.every(ring => ring.length >= 3 && ring.every(p => p.every(isReading)))));
  const domain = computed(() => {
    let west = Infinity, east = -Infinity, north = -Infinity, south = Infinity, low = Infinity, high = -Infinity;
    for (const region of rows()) {
      if (isReading(region.value)) { low = Math.min(low, region.value); high = Math.max(high, region.value); }
      for (const ring of region.rings) for (const [lon, lat] of ring) {
        west = Math.min(west, lon); east = Math.max(east, lon);
        north = Math.max(north, lat); south = Math.min(south, lat);
      }
    }
    return { lon: (east + west) / 2, lat: (north + south) / 2, w: east - west, h: north - south, low, high };
  });
  function projection(box: CanvasSize) {
    const { lon, lat, w, h } = domain();
    const ratio = Math.max(.01, Math.cos(lat * Math.PI / 180));
    const sy = Math.min(Math.max(1, box.width - 14) / Math.max(w * ratio, 1e-8),
      Math.max(1, box.height - 14) / Math.max(h, 1e-8));
    const sx = sy * ratio;
    return {
      xy: ([x, y]: PlotCoordinate) => ({ x: box.width / 2 + sx * (x - lon), y: box.height / 2 - sy * (y - lat) }),
      ll: (p: Point): PlotCoordinate => [lon + (p.x - box.width / 2) / sx, lat - (p.y - box.height / 2) / sy],
    };
  }
  return <Interactive control={props} rows={rows()} describe={i => props.describe?.(rows()[i]) ??
      rows()[i].label + " · " + (rows()[i].value ?? "—")}
    pick={(p, box) => {
      const coordinate = projection(box).ll(p);
      return rows().findLastIndex(region => containsRegion(region.rings, coordinate));
    }}
    draw={(cx, box, index) => {
      const { xy } = projection(box);
      const { low, high } = domain();
      rows().forEach((region, i) => {
        cx.beginPath();
        for (const ring of region.rings) {
          ring.forEach((coord, j) => { const p = xy(coord); if (!j) cx.moveTo(p.x, p.y); else cx.lineTo(p.x, p.y); });
          cx.closePath();
        }
        cx.fillStyle = props.color?.(region) ?? (isReading(region.value) ? paint(0) : token("border"));
        cx.globalAlpha = props.color || !isReading(region.value) ? 1 : .2 + .76 * (region.value - low) / (high - low || 1);
        cx.fill("evenodd"); cx.globalAlpha = 1;
        cx.lineWidth = i === index ? 3 : 1.5; cx.strokeStyle = i === index ? token("foreground") : token("card"); cx.stroke();
        const p = xy(region.labelAt), w = Math.min(82, 14 + region.label.length * 12);
        cx.fillStyle = token("card"); cx.beginPath(); cx.roundRect(p.x - w / 2, p.y - 10, w, 20, 5); cx.fill();
        text(cx, region.label, p.x, p.y, w - 6, "center", token("foreground"));
      });
    }} />;
});
