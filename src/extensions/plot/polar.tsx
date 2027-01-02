import { Canvas, computed, token, View, type CanvasSize, type Point } from "nsh";
import { defineStyledComponent, useI18n } from "maomi-ui";
import { chartHeight, clamp, Interactive, paint, point, short, text,
  type BaseChartProps, type LinkedPlotProps, type Pen } from "./frame";
import { isReading } from "./analysis";
import { vennDistance, vennRegions, type ValueDatum } from "./statistics";

const circle = 2 * Math.PI;
const origin = -Math.PI / 2;

export interface RosePlotProps extends LinkedPlotProps {
  data: readonly ValueDatum[];
  innerRadius?: number;
  /** The default encodes magnitude by sector area. */
  scale?: "area" | "radius";
}
export interface RadialBarPlotProps extends LinkedPlotProps {
  data: readonly ValueDatum[];
  max?: number;
}

function radialFrame(box: CanvasSize) {
  const wide = box.width > 340;
  const w = wide ? Math.min(box.height + 38, box.width * .61) : box.width;
  return { x: w / 2, y: box.height / 2, r: Math.max(1, Math.min(w, box.height) / 2 - 9), w, wide };
}

function polarSeries(props: RosePlotProps | RadialBarPlotProps, rings: boolean) {
  const rows = computed(() => props.data.filter(row => isReading(row.value) && row.value >= 0));
  const max = computed(() => {
    if ("max" in props && isReading(props.max) && props.max > 0) return props.max;
    return rows().reduce((s,r) => Math.max(s,r.value!), 0) || 1;
  });
  function sector(i: number, r: number) {
    const n = rows().length, v = Math.min(1, rows()[i].value! / max());
    if (rings) {
      const step = r * .85 / n;
      return { start: origin, end: origin + circle * v, out: r - i * step, inner: r - (i + .8) * step };
    }
    const fraction = "innerRadius" in props && isReading(props.innerRadius) ? clamp(props.innerRadius, 0, .9) : 0;
    const inner = r * fraction;
    const out = "scale" in props && props.scale === "radius" ? inner + (r - inner) * v :
      Math.sqrt(inner * inner + (r * r - inner * inner) * v);
    const pad = Math.min(.018, .12 / n);
    return { start: origin + i * circle / n + pad, end: origin + (i + 1) * circle / n - pad, out, inner };
  }
  function pick(p: Point, box: CanvasSize) {
    const f = radialFrame(box), dx = p.x - f.x, dy = p.y - f.y;
    if (f.wide && p.x >= f.w) {
      const i = Math.floor((p.y - f.y) / 23 + rows().length / 2);
      return rows().length * 23 <= box.height && rows()[i] ? i : -1;
    }
    const distance = Math.hypot(dx,dy), angle = (Math.atan2(dy,dx) - origin + circle) % circle + origin;
    return rows().findIndex((_, i) => {
      const { start, end, inner, out } = sector(i, f.r);
      return distance >= inner && distance <= out && (rings || (angle >= start && angle < end));
    });
  }
  return <Interactive control={props} rows={rows()} describe={i => rows()[i].label + " · " + short(rows()[i].value!)}
    pick={pick} draw={(cx, box, active) => {
      const f = radialFrame(box), count = rows().length;
      rows().forEach((row,i) => {
        const { start, end, out, inner } = sector(i, f.r);
        const color = row.color ?? paint(i);
        const arc = (a: number, b: number, stroke: string) => {
          if (out <= inner || b <= a) return;
          cx.strokeStyle = stroke; cx.lineWidth = out - inner;
          cx.beginPath(); cx.arc(f.x, f.y, (out + inner) / 2, a, b); cx.stroke();
        };
        if (rings) arc(origin, origin + circle, token("muted"));
        cx.globalAlpha = active < 0 || i === active ? 1 : .42;
        arc(start, end, color);
        cx.globalAlpha = 1;
        if (f.wide && count * 23 <= box.height) {
          const y = f.y + (i + .5 - count / 2) * 23;
          point(cx, f.w + 6, y, 4, color);
          text(cx, row.label, f.w + 17, y, box.width - f.w - 72, "left", token("foreground"));
          text(cx, short(row.value!), box.width - 6, y, 44, "right", token("foreground"));
        }
      });
    }} />;
}
export const RosePlot = defineStyledComponent<RosePlotProps>("plot.Rose", [], props => polarSeries(props, false));
export const RadialBarPlot = defineStyledComponent<RadialBarPlotProps>("plot.RadialBar", [], props => polarSeries(props, true));

export interface LiquidPlotProps extends BaseChartProps {
  /** The display is clamped to the vessel, the reported value remains unchanged. */
  value: number | null;
  max?: number;
  color?: string;
  format?: (value: number) => string;
}

export const LiquidPlot = defineStyledComponent<LiquidPlotProps>("plot.Liquid", [], props => {
  const ratio = () => isReading(props.value) && isReading(props.max ?? 1) && (props.max ?? 1) > 0
    ? props.value / (props.max ?? 1) : null;
  const label = () => ratio() === null ? "—" : props.format?.(props.value!) ?? +(ratio()! * 100).toFixed(1) + "%";
  return <View class={props.class} classList={props.classList} testID={props.testID} accessible role="summary"
    accessibilityLabel={props.summary} accessibilityValue={{ text: label() }}>
    <Canvas accessibilityElementsHidden style={{ height: chartHeight(props.height) }} draw={(cx, box) => {
      const x = box.width / 2, y = box.height / 2, r = Math.max(1, Math.min(x,y) - 8);
      const color = props.color ?? paint(0);
      const v = clamp(ratio() ?? 0, 0, 1), level = y + r - v * r * 2;
      cx.save(); cx.beginPath(); cx.arc(x,y,r,0,circle); cx.clip();
      cx.fillStyle = token("muted"); cx.fillRect(0,0,box.width,box.height);
      for (const sign of [-1,1]) {
        cx.beginPath(); cx.moveTo(x-r, y+r);
        for (let i = 0; i <= 80; i++) {
          cx.lineTo(x + r * (i / 40 - 1), level + sign * r * Math.min(.06, v, 1-v) * Math.sin(i / 8));
        }
        cx.lineTo(x+r,y+r); cx.closePath(); cx.fillStyle = color; cx.globalAlpha = sign < 0 ? .22 : .62; cx.fill();
      }
      cx.restore(); cx.strokeStyle = color; cx.lineWidth = 2;
      cx.beginPath(); cx.arc(x,y,r+3,0,circle); cx.stroke();
      cx.fillStyle = token("card"); cx.beginPath(); cx.roundRect(x-r*.59,y-16,r*1.18,32,10); cx.fill();
      text(cx, label(), x, y, r, "center", token("foreground"), "bold 18px sans-serif");
    }} />
  </View>;
});

export interface VennPlotProps extends LinkedPlotProps {
  sets: readonly [ValueDatum, ValueDatum];
  intersection: number;
  /** Three-set view is schematic. All pair counts include the three-way overlap. */
  third?: { set: ValueDatum; withFirst: number; withSecond: number; all: number };
}
export const VennPlot = defineStyledComponent<VennPlotProps>("plot.Venn", [], props => {
  const i18n = useI18n();
  const rows = computed(() => {
    const [a,b] = props.sets;
    if (!isReading(a.value) || !isReading(b.value) || !isReading(props.intersection)
      || props.intersection < 0 || props.intersection > Math.min(a.value,b.value)) return [];
    if (props.third) {
      const { set, withFirst, withSecond, all } = props.third;
      if (!isReading(set.value) || !(a.value || b.value || set.value)) return [];
      try {
        return vennRegions(a.value,b.value,set.value,props.intersection,withFirst,withSecond,all).map(({mask,value}) => {
          const members = [a,b,set].filter((_, i) => mask & (1 << i));
          const label = members.map(row => row.label).join(" ∩ ");
          return { key: members.map(row => row.key).join("&"), value,
            label: mask === 7 ? label : i18n.locale().startsWith("zh") ? "仅 " + label : label + " only" };
        });
      } catch (error) {
        if (error instanceof RangeError) return [];
        throw error;
      }
    }
    if (!(a.value || b.value)) return [];
    return [a,b,{ key: a.key + "&" + b.key, label: i18n.locale().startsWith("zh") ? "交集" : "Intersection",
      value: props.intersection }];
  });
  const centers = [[-.55,-.32],[.55,-.32],[0,.63]];
  const labels = [[-1,-.57],[1,-.57],[0,-.76],[0,1.04],[-.67,.4],[.67,.4],[0,0]];
  const frame = (size: CanvasSize) => {
    const r = Math.min(Math.max(1,size.width - 12) / 3.1, (size.height - 42) / 2.95);
    return { r, x: size.width / 2, y: size.height / 2 - .155 * r };
  };
  function circles(size: CanvasSize) {
    const a = rows()[0].value!, b = rows()[1].value!, r = Math.sqrt(a / Math.PI), s = Math.sqrt(b / Math.PI);
    const d = vennDistance(a,b,props.intersection);
    const scale = Math.min(Math.max(1, size.width - 36) / (d + r + s), (size.height - 42) / (2 * Math.max(r,s)));
    const x = (size.width - (d+r+s)*scale)/2 + r * scale;
    return [{ x, r: r * scale }, { x: x + d * scale, r: s * scale }];
  }
  return <Interactive control={props} rows={rows()} describe={i => rows()[i].label + " · " + short(rows()[i].value!)}
    pick={(p,box) => {
      if (props.third) {
        const {x,y,r} = frame(box);
        const mask = centers.reduce((bits,[dx,dy],i) =>
          Math.hypot(x+r*dx-p.x,y+r*dy-p.y) < r ? bits | (1 << i) : bits,0);
        return mask - 1;
      }
      const [a,b] = circles(box).map(c => Math.hypot(c.x-p.x, box.height/2-p.y) < c.r);
      return a && b ? 2 : a ? 0 : b ? 1 : -1;
    }}
    draw={(cx: Pen,box,active) => {
      if (props.third) {
        const {x,y,r} = frame(box);
        const sets = [...props.sets,props.third.set];
        centers.forEach(([dx,dy],i) => {
          const color = sets[i].color ?? paint(i);
          cx.globalAlpha = (active + 1) & (1 << i) ? .4 : .18;
          point(cx,x+r*dx,y+r*dy,r,color);
          cx.globalAlpha = 1; cx.lineWidth = 1.5; cx.strokeStyle = color; cx.stroke();
          text(cx,sets[i].label + " · " + short(sets[i].value!),box.width * [.25,.75,.5][i],
            i === 2 ? box.height-10 : 10,box.width*.48,"center",token("foreground"));
        });
        labels.forEach(([dx,dy],i) => {
          const px=x+r*dx, py=y+r*dy;
          if (active === i) {
            point(cx,px,py,Math.min(15,r*.29),token("card"));
            cx.lineWidth=1.5; cx.strokeStyle=token("foreground"); cx.stroke();
          }
          text(cx,short(rows()[i].value!),px,py,r*.54,"center",token("foreground"),"bold 12px sans-serif");
        });
        return;
      }
      const y = box.height/2, [a,b] = circles(box);
      [a,b].forEach((c,i) => {
        if (c.r > 0) {
          const color = props.sets[i].color ?? paint(i);
          cx.globalAlpha = active === i ? .52 : .29; point(cx, c.x, y, c.r, color);
          cx.globalAlpha = 1; cx.lineWidth = 2; cx.strokeStyle = color; cx.stroke();
        }
        text(cx, rows()[i].label + " · " + short(rows()[i].value!), box.width * (i ? .75 : .25),
          i ? box.height - 10 : 10, box.width * .48, "center", token("foreground"));
      });
      const x = (a.x + a.r + b.x - b.r)/2;
      text(cx, short(props.intersection), x, y, 62, "center", token("foreground"), "bold 14px sans-serif");
    }} />;
});
