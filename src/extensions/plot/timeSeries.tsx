import { computed, signal, Text, token, View } from "nsh";
import { Button, defineStyledComponent, typography, useI18n } from "maomi-ui";
import { bounds, clamp, Interactive, line, paint, point, short, text, type LinkedPlotProps } from "./frame";
import type { PlotInterval } from "./analysis";
import { seriesWindow, type SeriesIndex } from "./indexed";
import { PlotNavigator } from "./charts";
import type { PlotRange } from "./series";

export interface TimeSeriesPlotProps extends LinkedPlotProps {
  data: SeriesIndex;
  /** Inclusive raw sample indices. Omit range to let the chart own the window. */
  range?: PlotRange | null;
  onRangeChange?: (range: PlotRange) => void;
  formatIndex?: (index: number) => string;
  formatValue?: (value: number) => string;
  color?: string;
  zoomable?: boolean;
  showExtrema?: boolean;
}

/** A viewport on a pre-indexed, uniformly sampled signal. Only the visible path is materialized. */
export const TimeSeriesPlot = defineStyledComponent<TimeSeriesPlotProps>("plot.TimeSeries", [], props => {
  const i18n = useI18n();
  const t = (zh: string,en: string) => i18n.locale().startsWith("zh") ? zh : en;
  const id = (part: string) => props.testID && props.testID + "-" + part;
  const owned = signal<PlotRange | null>(null);
  const brush = signal<PlotInterval | null>(null);
  const n = () => props.data.length;
  const focus = computed(() => {
    const range = props.range === undefined ? owned() : props.range;
    if (range && range.from > range.to) throw new RangeError("Invalid series range");
    return (range ? seriesWindow(n(),range.to-range.from+1,(range.from+range.to)/2) : seriesWindow(n())) ?? {from:0,to:-1};
  });
  const span = () => focus().to - focus().from + 1;
  const label = (i: number) => props.formatIndex?.(i) ?? String(i);
  const value = (v: number | null) => v === null ? "—" : props.formatValue?.(v) ?? short(v);
  const rows = computed(() => {
    const {from,to} = focus();
    return {length: to-from+1,
      row: (i: number) => ({key:String(i+from),label:label(i+from)}),
      findKey: (key: string) => {
        const i = Number(key);
        return String(i) === key && Number.isInteger(i) && i >= from && i <= to ? i-from : -1;
      },
    };
  });
  const selectedRange = computed(() => {
    const r = brush();
    return r && +r.from >= focus().from && +r.to <= focus().to ? r : null;
  });
  const stats = computed(() => n() ? props.data.summary(focus()) : null);
  const pixels = signal(600);
  const samples = computed(() => n() ? props.data.sample(pixels(),focus()) : []);
  const canZoom = () => props.zoomable !== false && n() > 1;
  function change(size: number, center?: number) {
    const next = seriesWindow(n(),size,center);
    if (!next) return;
    brush.set(null);
    if (props.range === undefined) owned.set(size >= n() ? null : next);
    props.onRangeChange?.(next);
    if (props.cursor != null) props.onCursorChange?.(null);
  }
  const center = () => (focus().from + focus().to)/2;
  return <View style={{gap: 8}}>
    <If when={canZoom()}>
      <View style={{flexDirection:"row", alignItems:"center", flexWrap:"wrap", gap:6}}>
        <Button testID={id("in")} size="small" appearance="secondary" label={t("放大","Zoom in")}
          disabled={span() <= 2} onPress={() => change(Math.max(2,Math.ceil(span()/4)),center())} />
        <Button testID={id("out")} size="small" appearance="secondary" label={t("缩小","Zoom out")}
          disabled={span() >= n()} onPress={() => change(span()*4,center())} />
        <Button testID={id("peak")} size="small" appearance="secondary" label={t("定位峰值","Find peak")}
          disabled={stats()?.maxIndex == null} onPress={() => change(Math.min(401,span()),stats()!.maxIndex!)} />
        <Button testID={id("selection")} size="small" appearance="secondary" label={t("放大选区","Zoom to selection")}
          disabled={!selectedRange()} onPress={() => {
            const r = selectedRange();
            if (r) change(+r.to - +r.from + 1,(+r.from + +r.to)/2);
          }} />
        <Button testID={id("reset")} size="small" appearance="subtle" label={t("全景","Fit all")}
          disabled={span() === n() && !brush()} onPress={() => change(n())} />
      </View>
    </If>
    <Interactive control={{...props,interval:selectedRange(),onBrush:canZoom() ? brush.set : undefined}}
      rows={rows()} onSize={box => pixels.set(Math.max(1,Math.floor(bounds(box,false).width)))}
      describe={i => label(i+focus().from) + " · " + value(props.data.valueAt(i+focus().from))}
      pick={(p,box) => {
        const b = bounds(box,false);
        return clamp(Math.round((p.x-b.left-1) / Math.max(1,b.width-2) * (span()-1)),0,span()-1);
      }}
      draw={(cx,box,current,selection) => {
        const b = bounds(box,false), info = stats();
        if (!info) return;
        const {from,to} = focus();
        const x = (i: number) => b.left + b.width*(from === to ? .5 : (i-from)/(to-from));
        const min = info.min ?? 0, max = info.max ?? 1;
        const padding = (max-min)*.1 || Math.max(1,Math.abs(min)*.1);
        const y = (v: number) => b.bottom - b.height*(v-min+padding)/(max-min+2*padding);
        for (let k=0; k<=4; k++) {
          const v = min-padding+(max-min+2*padding)*k/4;
          line(cx,b.left,y(v),b.left+b.width,y(v),token("border"));
          text(cx,short(v),b.left-5,y(v),b.left-6,"right");
        }
        const ticks = Math.min(span()-1,Math.max(1,Math.floor(b.width/96)));
        for (let k=0; k<=ticks; k++) {
          const i = from+Math.round((to-from)*k/(ticks||1));
          text(cx,label(i),x(i),b.bottom+15,Math.min(92,b.width/(ticks+1)),
            ticks === 0 ? "center" : !k ? "left" : k === ticks ? "right" : "center");
        }
        if (selection) {
          cx.fillStyle = paint(0); cx.globalAlpha = .13;
          cx.fillRect(x(+selection.from),b.top,Math.max(1,x(+selection.to)-x(+selection.from)),b.height);
          cx.globalAlpha = 1;
        }
        const values = samples(), color = props.color ?? paint(0);
        cx.strokeStyle = color; cx.lineWidth = 1.65; cx.beginPath();
        for (let i=0; i<values.length; i++) {
          const v = values[i];
          if (!i || v.breakBefore) cx.moveTo(x(v.index),y(v.value));
          else cx.lineTo(x(v.index),y(v.value));
        }
        cx.stroke();
        for (let j=0; j<values.length; j++) {
          const v = values[j];
          if ((span() <= 30) || ((!j || v.breakBefore) && (!values[j+1] || values[j+1].breakBefore)))
            point(cx,x(v.index),y(v.value),2.5,color);
        }
        if (props.showExtrema !== false && info.maxIndex !== null && info.minIndex !== null) {
          point(cx,x(info.minIndex),y(min),3.5,paint(1));
          point(cx,x(info.maxIndex),y(max),3.5,paint(4));
        }
        if (current >= 0) {
          const px = x(current+from), v = props.data.valueAt(current+from);
          cx.setLineDash([3,3]); line(cx,px,b.top,px,b.bottom,token("foreground")); cx.setLineDash([]);
          if (v !== null) point(cx,px,y(v),4,token("foreground"));
        }
      }} />
    <If when={canZoom() && span() < n() && span() > 1}>
      <PlotNavigator testID={id("pan")} label={t("平移时间窗口","Pan time window")}
        bounds={{from:0,to:n()-1}} value={focus()} onChange={r => change(span(),(r.from+r.to)/2)} />
    </If>
    <If when={!!stats() && !props.loading}>
      <Text testID={id("stats")} style={{...typography.caption,color:token("muted-foreground")}}>
        {label(focus().from)} – {label(focus().to)} · {i18n.formatNumber(span())}{t(" 个样本"," samples")} ·
        {" "}{t("绘制 ","Drawn ")}{i18n.formatNumber(samples().length)} · {t("最小 ","Min ")}{value(stats()?.min ?? null)}
        {" · "}{t("最大 ","Max ")}{value(stats()?.max ?? null)}
        {stats()?.missing ? " · " + t("缺测 ","Gaps ") + i18n.formatNumber(stats()!.missing) : ""}
      </Text>
    </If>
  </View>;
});
