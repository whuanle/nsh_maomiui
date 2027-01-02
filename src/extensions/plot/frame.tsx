import { Canvas, OffscreenCanvas, cleanup, computed, createAnimatedValue, effect, keymap, signal, Text, token, View,
  type CanvasRenderingContext2D, type CanvasSize, type Point, type ViewRef } from "nsh";
import { Button, typography, useI18n, type TailwindProps } from "maomi-ui";
import { brushBounds, categoryInterval, isReading,
  type PlotCategory, type PlotInterval } from "./analysis";

export interface BaseChartProps extends TailwindProps {
  summary: string;
  testID?: string;
  height?: number;
}

export interface LinkedPlotProps extends BaseChartProps {
  /** The same description is used for keyboard readout, hover and assistive technology. */
  formatTooltip?: (row: PlotCategory, index: number, text: string) => string;
  tooltip?: boolean;
  /** Show an explicit PNG action. The consumer decides where to save the image. */
  onExportImage?: (png: Blob) => void | Promise<void>;
  loading?: boolean;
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

export type Pen = CanvasRenderingContext2D;
const colors = ["chart-1", "chart-2", "chart-3", "chart-4", "chart-5"] as const;
export const paint = (i: number) => token(colors[i % colors.length]);
export const clamp = (n: number, min: number, max: number) => Math.max(min, Math.min(max, n));
export const short = (n: number) => Math.abs(n) >= 1000000 ? +(n / 1000000).toFixed(1) + "M"
  : Math.abs(n) >= 1000 ? +(n / 1000).toFixed(1) + "k" : String(+n.toFixed(3));
export function text(cx: Pen, label: string, x: number, y: number, width: number, align: "center" | "left" | "right" = "center",
  color = token("muted-foreground"), font = "11px sans-serif") {
  if (width < 1) return;
  cx.font = font; cx.fillStyle = color; cx.textAlign = align; cx.textBaseline = "middle";
  cx.fillText(label, x, y, width);
}
export function line(cx: Pen, x1: number, y1: number, x2: number, y2: number, color: string, width = 1) {
  cx.strokeStyle = color; cx.lineWidth = width;
  cx.beginPath(); cx.moveTo(x1, y1); cx.lineTo(x2, y2); cx.stroke();
}
export function point(cx: Pen, x: number, y: number, radius: number, fill: string) {
  cx.fillStyle = fill; cx.beginPath(); cx.arc(x, y, radius, 0, 2 * Math.PI); cx.fill();
}
export function chartHeight(value?: number) { return isReading(value) ? Math.max(128, value) : 208; }

interface VirtualRows {
  length: number;
  row(i: number): PlotCategory;
  findKey(key: string): number;
}
interface InteractiveProps {
  control: CategoryPlotProps;
  onSize?: (size: CanvasSize) => void;
  activate?: (index: number) => void;
  rows: readonly PlotCategory[] | VirtualRows;
  describe(index: number): string;
  pick(point: Point, size: CanvasSize): number;
  draw(cx: Pen, size: CanvasSize, index: number, brush: PlotInterval | null): void;
}

/** Pointer, keyboard and owned/controlled state are shared by all categorical plots. */
export function Interactive(props: InteractiveProps) {
  const i18n = useI18n();
  const local = signal<string | null>(null);
  const focused = signal(false);
  const side = signal<"left" | "right" | null>(null);
  const dragging = signal<number | null>(null);
  const drag = createAnimatedValue(0);
  let size: CanvasSize = { width: 0, height: 0 };
  let host: ViewRef | undefined;
  let start = 0, startX = 0, revision = 0;
  let anchor: number | null = null;
  const byKey = computed(() => {
    const rows = props.rows;
    if ("row" in rows) return rows.findKey;
    const ids = new Map(rows.map((r, i) => [r.key, i]));
    return (key: string) => ids.get(key) ?? -1;
  });
  const indexOf = (key?: string | null) => key == null ? -1 : byKey()(key);
  function row(i: number) {
    const rows = props.rows;
    return i < 0 || i >= rows.length ? undefined : "row" in rows ? rows.row(i) : rows[i];
  }
  function interval(a: number, b: number) {
    const rows = props.rows;
    if (!("row" in rows)) return categoryInterval(rows,a,b);
    const from = row(Math.min(a,b)), to = row(Math.max(a,b));
    return from && to ? {from:from.key,to:to.key} : null;
  }
  const cursor = () => props.control.cursor === undefined ? local() : props.control.cursor;
  const current = () => props.control.loading ? -1 : indexOf(cursor() ?? props.control.selected);
  const value = computed(() => {
    if (props.control.loading) return i18n.t("common.loading");
    const i = current();
    if (i < 0) return props.control.summary;
    const detail = props.describe(i);
    return props.control.formatTooltip?.(row(i)!, i, detail) ?? detail;
  });
  function move(index: number) {
    const key = row(index)?.key ?? null;
    if (props.control.loading || key === cursor()) return;
    local.set(key);
    props.control.onCursorChange?.(key);
  }
  function select(index: number) {
    const key = row(index)?.key;
    if (key !== undefined && props.activate) { props.activate(index); return; }
    if (key !== undefined && key !== props.control.selected) props.control.onSelect?.(key);
  }
  function brush(next: PlotInterval | null) {
    if (props.control.interval?.from !== next?.from || props.control.interval?.to !== next?.to)
      props.control.onBrush?.(next);
  }
  const pick = (p: Point) => props.control.loading || !size.width || !props.rows.length ? -1 : props.pick(p, size);
  function rangeAt(x: number) { return interval(start, pick({ x, y: 0 })); }
  const preview = computed(() => dragging() === null ? props.control.interval ?? null : rangeAt(dragging()!));
  function step(key: string, extend = false) {
    const n = props.rows.length;
    if (!n) return;
    const i = current();
    side.set(null);
    if (key === "Escape") { anchor = null; move(-1); brush(null); return; }
    if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(key)) return;
    const next = key === "Home" ? 0 : key === "End" ? n - 1 :
      clamp(i + (key === "ArrowLeft" ? -1 : 1), 0, n - 1);
    if (!extend || !props.control.onBrush) anchor = null;
    else {
      anchor ??= Math.max(0, i);
      brush(interval(anchor, next));
    }
    move(next);
  }
  effect(() => {
    if (!focused() || !props.rows.length || props.control.loading) return;
    cleanup(keymap.bind({
      left: () => step("ArrowLeft"), right: () => step("ArrowRight"),
      home: () => step("Home"), end: () => step("End"),
      "shift+left": () => step("ArrowLeft", true), "shift+right": () => step("ArrowRight", true),
      ...(props.control.interval ? { escape: () => step("Escape") } : {}),
    }, { forFocus: true, when: "notEditing", repeat: true }));
  });
  const exporting = signal(false), failed = signal(false);
  let mounted = true;
  cleanup(() => { revision++; mounted = false; });
  async function exportImage() {
    const callback = props.control.onExportImage;
    if (!callback || exporting() || !props.rows.length) return;
    failed.set(false);
    exporting.set(true);
    try {
      const box = { width: Math.max(1, Math.round(size.width - 2)), height: Math.max(1, Math.round(size.height - 2)) };
      const canvas = new OffscreenCanvas(box.width, box.height);
      const ctx = canvas.getContext("2d");
      ctx.fillStyle = token("background"); ctx.fillRect(0, 0, box.width, box.height);
      props.draw(ctx, box, -1, props.control.interval ?? null);
      const png = await canvas.convertToBlob({ scale: 2 });
      if (mounted) await callback(png);
    } catch {
      if (mounted) failed.set(true);
    } finally {
      if (mounted) exporting.set(false);
    }
  }
  return (
    <View style={{ gap: 5 }}>
      <View testID={props.control.testID} ref={node => { host = node; }} class={props.control.class}
        classList={props.control.classList} accessible focusable={!!props.rows.length && !props.control.loading} disabled={props.control.loading}
        role={props.control.onSelect || props.activate ? "button" : "summary"} accessibilityLabel={props.control.summary}
        accessibilityValue={{ text: value() }}
        accessibilityHint={i18n.locale().startsWith("zh") ? "左右键读取各项，回车选择" : "Arrow keys browse items. Enter selects."}
        style={{ height: chartHeight(props.control.height), borderWidth: 1, borderRadius: 7,
          borderColor: focused() ? token("ring") : "transparent" }}
        onLayout={e => { size = e.bounds.size;
          props.onSize?.({ width: Math.max(1,size.width - 2), height: Math.max(1,size.height - 2) }); }}
        onFocus={() => { focused.set(true); if (current() < 0) move(0); }}
        onBlur={() => { focused.set(false); anchor = null; move(-1); }}
        onMouseMove={e => {
          side.set(e.position.x < size.width / 2 ? "right" : "left");
          if (dragging() !== null) dragging.set(e.position.x);
          move(pick(e.position));
        }}
        onMouseLeave={() => { side.set(null); if (!focused()) move(-1); }}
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
        {!props.control.loading && props.rows.length
          ? <Canvas accessibilityElementsHidden style={{ flex: 1, pointerEvents: "none" }}
              draw={(cx, box) => props.draw(cx, box, current(), preview())} />
          : <Text style={{ ...typography.body, color: token("muted-foreground"), margin: "auto" }}>{i18n.t(props.control.loading ? "common.loading" : "plot.empty")}</Text>}
        {props.control.tooltip !== false && side() && current() >= 0 && dragging() === null
          ? <View accessibilityElementsHidden style={{ position: "absolute", top: 6, maxHeight: "80%", overflow: "hidden", pointerEvents: "none",
              ...(side() === "right" ? { right: 8 } : { left: 8 }), maxWidth: "62%", borderRadius: 6,
              borderWidth: 1, borderColor: token("border"), backgroundColor: token("card"), padding: 7 }}>
              <Text testID={props.control.testID && props.control.testID + "-tooltip"}
                style={{ ...typography.caption, color: token("foreground") }}>{value()}</Text>
            </View> : null}
      </View>
      <Text testID={props.control.testID && props.control.testID + "-readout"}
        style={{ ...typography.caption, color: token("foreground"), minHeight: 16 }}>{value()}</Text>
      {props.control.onExportImage ? <View style={{ flexDirection: "row", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
        <Button testID={props.control.testID && props.control.testID + "-export"} size="small" appearance="secondary"
          label={i18n.locale().startsWith("zh") ? "导出 PNG" : "Export PNG"}
          disabled={exporting() || !props.rows.length || props.control.loading} onPress={exportImage} />
        {failed() ? <Text testID={props.control.testID && props.control.testID + "-export-error"}
          style={{ ...typography.caption, color: token("foreground") }}>
          {i18n.locale().startsWith("zh") ? "当前环境无法导出图片" : "Image export unavailable"}
        </Text> : null}
      </View> : null}
    </View>
  );
}

export function bounds(size: CanvasSize, right: boolean) {
  const left = Math.min(43, size.width * .18), top = 12;
  const width = Math.max(1, size.width - left - (right ? left : 9));
  const height = Math.max(1, size.height - top - 27);
  return { left, top, width, height, bottom: top + height };
}
export function categoryAt(p: Point, size: CanvasSize, count: number, dual = false, positions?: readonly number[]) {
  const b = bounds(size, dual);
  if (positions?.length) {
    const x = (p.x - b.left) / b.width;
    let lo = 0, hi = count - 1;
    while (lo < hi) {
      const mid = (lo + hi) >>> 1;
      if (x <= (positions[mid] + positions[mid + 1]) / 2) hi = mid;
      else lo = mid + 1;
    }
    return lo;
  }
  return clamp(Math.floor((p.x - b.left) / b.width * count), 0, count - 1);
}
function scale(lo: number, hi: number) {
  if (!Number.isFinite(lo) || !Number.isFinite(hi)) return [0, 1];
  const pad = hi === lo ? Math.max(1, Math.abs(hi) * .05) : 0;
  const spacing = (hi - lo + 2 * pad) / 4;
  const power = 10 ** Math.floor(Math.log10(spacing));
  for (const unit of [1, 1.25, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10, 12.5, 15, 20]) {
    const step = unit * power;
    const low = Math.floor((lo - pad) / step) * step;
    if (low + 4 * step >= hi + pad) return [low, low + 4 * step];
  }
  return [lo - pad, hi + pad];
}
export interface AxisOptions {
  positions?: readonly number[];
  logarithmic?: boolean;
  integerTicks?: boolean;
  labelAngle?: "auto" | 0 | 45;
  formatTick?: (n: number, axis: "left" | "right") => string;
}

export function axes(cx: Pen, size: CanvasSize, rows: readonly PlotCategory[], extent: number[], secondary: number[] | null,
  index: number, brush: PlotInterval | null, primary = true, bands: readonly ComboBand[] = [], options: AxisOptions = {}) {
  const b = bounds(size, !!secondary);
  const x = (i: number) => b.left + (options.positions?.[i] ?? (i + .5) / rows.length) * b.width;
  let slot = b.width / rows.length;
  if (options.positions) for (let i = 1; i < rows.length; i++) slot = Math.min(slot, x(i) - x(i - 1));
  cx.font = "11px sans-serif";
  const crowded = rows.some((r, i) => i > 0 && cx.measureText(r.label).width + 8 > x(i) - x(i - 1));
  const rotate = options.labelAngle === 45 || (options.labelAngle !== 0 && crowded && size.height >= 155);
  if (rotate) { b.bottom -= 26; b.height -= 26; }
  const log = options.logarithmic;
  const left = log ? [Math.floor(Math.log10(extent[0])), Math.ceil(Math.log10(extent[1]))] : scale(extent[0], extent[1]);
  if (options.integerTicks) left[1] = left[0] + Math.ceil((left[1] - left[0]) / 4) * 4;
  if (left[1] === left[0]) left[1] += 1;
  const right = secondary ? scale(secondary[0], secondary[1]) : left;
  function y(n: number, axis = "left") {
    const [min, max] = axis === "right" ? right : left;
    const value = log && axis === "left" ? n > 0 ? Math.log10(n) : min : n;
    return b.bottom - (value - min) / (max - min) * b.height;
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
  const steps = log ? Math.min(5, left[1] - left[0]) : 4;
  for (let i = 0; i <= steps; i++) {
    const pos = b.bottom - b.height * i / steps;
    line(cx, b.left, pos, b.left + b.width, pos, token("border"));
    const value = left[0] + (left[1] - left[0]) * i / steps;
    const a = log ? 10 ** value : value;
    const r = right[0] + (right[1] - right[0]) * i / steps;
    if (primary) text(cx, options.formatTick?.(a, "left") ?? (log && a < .001 ? a.toExponential(0) : short(a)),
      b.left - 5, pos, b.left - 6, "right");
    if (secondary) text(cx, options.formatTick?.(r, "right") ?? short(r), b.left + b.width + 5, pos, b.left - 6, "left");
  }
  // Measure rendered strings. Never draw a label over the previous one, even on an irregular time axis.
  let end = -Infinity;
  const stride = options.positions ? 1 : Math.max(1, Math.floor(18 / slot));
  for (let i = 0; i < rows.length; i += stride) {
    const row = rows[i], center = x(i);
    if (center < end + 5) continue;
    const labelWidth = cx.measureText(row.label).width;
    if (rotate) {
      const width = Math.min(52, labelWidth, center * 1.25);
      if (center - width * .71 < end + 5) continue;
      cx.save(); cx.translate(center, b.bottom + 9); cx.rotate(-Math.PI / 4);
      text(cx, row.label, 0, 0, width + 1, "right"); cx.restore();
      end = center + 4;
    } else {
      const w = Math.min(labelWidth + 1, center * 2, 2 * (size.width - center), Math.max(55, slot - 5));
      if (center - w / 2 < end + 5) continue;
      text(cx, row.label, center, b.bottom + 15, w);
      end = center + w / 2;
    }
  }
  const selection = brush && brushBounds(rows.length, rows.findIndex(row => row.key === brush.from),
    rows.findIndex(row => row.key === brush.to), options.positions);
  if (selection) {
    cx.fillStyle = paint(0); cx.globalAlpha = .13;
    cx.fillRect(b.left + selection[0] * b.width, b.top, (selection[1] - selection[0]) * b.width, b.height);
    cx.globalAlpha = 1;
  }
  if (primary && !log && left[0] < 0 && left[1] > 0) line(cx, b.left, y(0), b.left + b.width, y(0), token("muted-foreground"));
  function crosshair(value?: number, axis?: string) {
    if (index < 0) return;
    cx.setLineDash([3, 3]);
    line(cx, x(index), b.top, x(index), b.bottom, token("foreground"));
    if (value !== undefined) line(cx, b.left, y(value, axis), b.left + b.width, y(value, axis), token("foreground"));
    cx.setLineDash([]);
    if (value !== undefined) point(cx, x(index), y(value, axis), 4, token("foreground"));
  }
  return { x, y, slot, crosshair, box: b };
}

export interface ComboBand {
  from: number;
  to: number;
  axis?: "left" | "right";
  color: string;
}

