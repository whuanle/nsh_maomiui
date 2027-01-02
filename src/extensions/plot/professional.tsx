import { Canvas, computed, signal, Text, token, View, type Point, type CanvasSize } from "nsh";
import { Button, defineStyledComponent, Toggle, typography, useI18n, type TailwindProps } from "maomi-ui";
import { comboLayout, lineIndices, plotTimePositions, plotWindow, type PlotInterval, containsRegion, isReading, type BoxValues, type ComboDatum, type ComboSeries,
  type PlotCategory, type PlotCoordinate } from "./analysis";
import { axes, categoryAt, chartHeight, clamp, Interactive, line, paint, point, short, text,
  type BaseChartProps, type CategoryPlotProps, type ComboBand, type LinkedPlotProps } from "./frame";

export type { BaseChartProps, CategoryPlotProps, ComboBand, LinkedPlotProps } from "./frame";

export interface PlotLegendProps extends TailwindProps {
  series: readonly (PlotCategory & { color?: string; kind?: ComboSeries["kind"] })[];
  testID?: string;
  hidden: readonly string[];
  onHiddenChange: (keys: string[]) => void;
}

/** Externally controlled so one legend can filter several linked plots. */
export const PlotLegend = defineStyledComponent<PlotLegendProps>("plot.Legend", [], props => {
  const visible = computed(() => props.series.filter(item => !props.hidden.includes(item.key)));
  return <View class={props.class} classList={props.classList} testID={props.testID}
    style={{ flexDirection: "row", flexWrap: "wrap", gap: 8, alignItems: "center" }}>
    {props.series.map((item, i) => {
      const shown = () => !props.hidden.includes(item.key);
      return <View style={{ flexDirection: "row", alignItems: "center", gap: 3 }}>
        <View accessibilityElementsHidden style={{ width: 11, height: item.kind === "line" ? 3 : 10,
          borderRadius: 2, backgroundColor: shown() ? item.color ?? paint(i) : token("border") }} />
        <Toggle label={item.label} size="small" testID={props.testID && props.testID + "-" + item.key}
          pressed={shown()} disabled={shown() && visible().length === 1}
          onPressedChange={next => props.onHiddenChange(next
            ? props.hidden.filter(key => key !== item.key) : [...props.hidden, item.key])} />
      </View>;
    })}
  </View>;
});

/** Reference lines use an axis value. Point callouts follow a series' rendered stack height. */
export type ComboAnnotation = { label: string; color?: string } & (
  { value: number; axis?: "left" | "right" } | { at: string; series: string }
);

export interface ComboPlotProps extends CategoryPlotProps {
  data: readonly ComboDatum[];
  series: readonly ComboSeries[];
  hidden?: readonly string[];
  onHiddenChange?: (keys: string[]) => void;
  /** Opt in to a built-in legend. Omit hidden to let the chart own its state. */
  legend?: boolean;
  percent?: boolean;
  zoomable?: boolean;
  window?: PlotInterval | null;
  onWindowChange?: (window: PlotInterval | null) => void;
  xScale?: "category" | "time";
  yScale?: "linear" | "log";
  labelAngle?: "auto" | 0 | 45;
  formatTick?: (value: number, axis: "left" | "right") => string;
  /** A band is clipped to the visible axis and never changes its scale. */
  bands?: readonly ComboBand[];
  annotations?: readonly ComboAnnotation[];
  /** Preserve extrema at screen resolution for dense lines. Disable to draw every segment. */
  sampling?: boolean;
}

export const ComboPlot = defineStyledComponent<ComboPlotProps>("plot.Combo", [], props => {
  const local = signal<string[]>([]);
  const hidden = computed(() => {
    if (props.hidden !== undefined) return props.hidden;
    const keys = local().filter(key => props.series.some(s => s.key === key));
    return keys.length < props.series.length ? keys : [];
  });
  const viewport = signal<PlotInterval | null>(null);
  const range = computed(() => plotWindow(props.data, props.window === undefined ? viewport() : props.window));
  const visible = computed(() => range().interval ? props.data.slice(range().start, range().end) : props.data);
  const actions = [["in","放大","Zoom in"],["out","缩小","Zoom out"],["left","前移","Earlier"],
    ["right","后移","Later"],["reset","复位","Reset"]] as const;
  const selection = computed(() => props.interval && plotWindow(visible(), props.interval).interval);
  function changeWindow(id: typeof actions[number][0] | "selection") {
    const next = id === "selection" ? selection() ?? null : plotWindow(props.data, range().interval, id).interval;
    if (props.window === undefined) viewport.set(next);
    props.onWindowChange?.(next);
    if (props.interval) props.onBrush?.(null);
    if (props.cursor) props.onCursorChange?.(null);
  }
  const positions = computed(() => props.xScale === "time" ? plotTimePositions(visible()) : undefined);
  const data = computed(() => comboLayout(visible(), props.series, hidden(),
    { percent: props.percent, logarithmic: props.yScale === "log" }));
  const dual = () => data().active.some(s => s.axis === "right");
  const domain = computed(() => {
    const raw = data().domain;
    const result = { left: [...raw.left], right: [...raw.right] };
    for (const a of props.annotations ?? []) {
      if (!("value" in a) || !isReading(a.value)) continue;
      const axis = a.axis ?? "left";
      if (axis === "left" && props.yScale === "log" && a.value <= 0) continue;
      result[axis][0] = Math.min(result[axis][0], a.value);
      result[axis][1] = Math.max(result[axis][1], a.value);
    }
    return result;
  });
  // Cache indices per layout. Cursor updates do not rescan the series.
  const paths = computed(() => {
    const { points, active } = data(), times = positions(), sample = props.sampling !== false;
    const cache = new Map<number, { width: number; path: number[] }>();
    return (column: number, width: number) => {
      const previous = cache.get(column);
      if (previous?.width === width) return previous.path;
      const path = lineIndices(points.length, i => points[i][column]?.end,
        sample ? Math.max(1, Math.floor(width)) : Number.MAX_SAFE_INTEGER, sample ? times : undefined,
        active[column].item.connectNulls);
      cache.set(column, { width, path });
      return path;
    };
  });
  const i18n = useI18n();
  function describe(i: number) {
    return [visible()[i].label, ...data().active.map(({ item, stack }, column) => {
      const point = data().points[i]?.[column];
      const unit = stack && props.percent ? "%" : item.unit ?? "";
      return item.label + " " + (point ? i18n.formatNumber(point.value) + unit : "—");
    }), ...(props.annotations ?? []).flatMap(a => "at" in a && a.at === visible()[i].key &&
      data().points[i][data().active.findIndex(s => s.item.key === a.series)] ? [a.label] : [])].join(" · ");
  }
  return <View style={{ gap: 6 }}>
    {props.legend ? <PlotLegend testID={props.testID && props.testID + "-legend"} series={props.series} hidden={hidden()}
      onHiddenChange={keys => {
        if (props.hidden === undefined) local.set(keys);
        props.onHiddenChange?.(keys);
      }} /> : null}
    {props.zoomable ? <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
      {actions.map(([id,zh,en]) => <Button size="small" appearance="secondary"
        testID={props.testID && props.testID + "-" + id} label={i18n.locale().startsWith("zh") ? zh : en}
        disabled={id === "left" ? range().start === 0 : id === "right" ? range().end === props.data.length :
          id === "in" ? visible().length <= 2 : !range().interval} onPress={() => changeWindow(id)} />)}
      {props.onBrush ? <Button size="small" appearance="secondary"
        testID={props.testID && props.testID + "-selection"}
        label={i18n.locale().startsWith("zh") ? "放大选区" : "Zoom to selection"}
        disabled={!selection()} onPress={() => changeWindow("selection")} /> : null}
    </View> : null}
    <Interactive control={props} rows={data().active.length ? visible() : []} describe={describe}
      pick={(p, s) => categoryAt(p, s, visible().length, dual(), positions())} draw={(cx, box, index, brush) => {
        const { active, groups, points } = data();
        const { x, y, slot, crosshair, box: plot } = axes(cx, box, visible(), domain().left, dual() ? domain().right : null,
          index, brush, active.some(s => s.axis === "left"), props.bands, {
            positions: positions(), logarithmic: props.yScale === "log", labelAngle: props.labelAngle,
            formatTick: props.formatTick,
          });
        const width = slot * .7 / Math.max(1, groups);
        for (const kind of ["area", "bar", "line"]) active.forEach(({ item, index: palette, axis, slot: group }, column) => {
          if (item.kind !== kind) return;
          const color = item.color ?? paint(palette);
          if (kind === "line") {
            const path = paths()(column, plot.width);
            cx.beginPath(); cx.lineWidth = 2.4; cx.strokeStyle = color;
            if (item.dashed) cx.setLineDash([6, 4]);
            let prev = -1;
            for (const i of path) {
              if (i < 0) { prev = -1; continue; }
              const end = y(points[i][column]!.end, axis);
              if (prev < 0) cx.moveTo(x(i), end);
              else {
                if (item.curve === "stepAfter") cx.lineTo(x(i), y(points[prev][column]!.end, axis));
                if (item.curve === "stepBefore") cx.lineTo(x(prev), end);
                cx.lineTo(x(i), end);
              }
              prev = i;
            }
            cx.stroke(); cx.setLineDash([]);
            for (let j = 0; j < path.length; j++) {
              const i = path[j];
              if (i < 0 || (slot < 12 && (path[j-1] >= 0 || path[j+1] >= 0))) continue;
              const end = y(points[i][column]!.end, axis);
              point(cx, x(i), end, 4, token("card")); point(cx, x(i), end, 2.5, color);
            }
            return;
          }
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
              if (prev && kind === "area") {
                cx.beginPath(); cx.moveTo(x(i - 1), y(prev.start, axis)); cx.lineTo(x(i - 1), y(prev.end, axis));
                cx.lineTo(x(i), end); cx.lineTo(x(i), y(value.start, axis)); cx.closePath();
                cx.fillStyle = color; cx.globalAlpha = .33; cx.fill(); cx.globalAlpha = 1;
              }
              if (prev) line(cx, x(i - 1), y(prev.end, axis), x(i), end, color, 2.4);
              if (slot >= 12 || !prev || i === index) {
                point(cx, x(i), end, 4, token("card")); point(cx, x(i), end, 2.5, color);
              }
            }
          });
        });
        const placed: { x: number; y: number; width: number }[] = [];
        for (const a of props.annotations ?? []) {
          const color = a.color ?? token("foreground");
          let px: number, py: number;
          const rule = "value" in a;
          if (rule) {
            const axis = a.axis ?? "left";
            if (!isReading(a.value) || !active.some(s => s.axis === axis) ||
              (axis === "left" && props.yScale === "log" && a.value <= 0)) continue;
            py = y(a.value, axis);
            px = axis === "left" ? plot.left : plot.left + plot.width;
            cx.setLineDash([5, 4]);
            line(cx, plot.left, py, plot.left + plot.width, py, color, 1.5);
            cx.setLineDash([]);
          } else {
            const i = visible().findIndex(r => r.key === a.at);
            const column = active.findIndex(s => s.item.key === a.series);
            const v = points[i]?.[column];
            if (!v) continue;
            const s = active[column];
            px = x(i) + (s.slot >= 0 ? (s.slot + .5) * width - slot * .35 : 0);
            py = y(v.end, s.axis);
            point(cx, px, py, 5, token("card")); point(cx, px, py, 3.5, color);
          }
          cx.font = "11px sans-serif";
          const w = Math.min(plot.width, 152, cx.measureText(a.label).width + 14);
          const left = clamp(px - w / 2, plot.left, plot.left + plot.width - w);
          for (const offset of [-16, 16, -38, 38]) {
            const cy = py + offset;
            if (cy - 9 < 1 || cy + 9 > plot.bottom ||
                placed.some(p => Math.abs(p.y - cy) < 21 && left < p.x + p.width + 4 && left + w + 4 > p.x)) continue;
            placed.push({ x: left, y: cy, width: w });
            if (!rule) line(cx, px, py, px, cy, color);
            cx.beginPath(); cx.roundRect(left, cy - 9, w, 18, 4);
            cx.fillStyle = token("card"); cx.fill();
            cx.lineWidth = 1; cx.strokeStyle = color; cx.stroke();
            text(cx, a.label, left + w / 2, cy, w - 8, "center", token("foreground"));
            break;
          }
        }
        const last = points[index]?.findLastIndex(p => p !== null) ?? -1;
        crosshair(points[index]?.[last]?.end, active[last]?.axis);
      }} />
  </View>;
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
