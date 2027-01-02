import { computed, token, type CanvasSize } from "nsh";
import { defineStyledComponent } from "maomi-ui";
import { Interactive, paint, point, short, text, type LinkedPlotProps } from "./frame";
import { packHierarchy, partitionHierarchy, wordLayout, type HierarchyDatum, type WordBox } from "./layouts";
import type { ValueDatum } from "./statistics";
import { isReading } from "./analysis";

export interface HierarchyPlotProps extends LinkedPlotProps {
  data: readonly HierarchyDatum[];
  /** When set to a parent, display its children. Missing keys fall back to the full tree. */
  rootKey?: string | null;
}

const tau = Math.PI * 2;
const radius = (box: CanvasSize) => Math.max(1, Math.min(box.height, box.width) / 2 - 6);
export const SunburstPlot = defineStyledComponent<HierarchyPlotProps>("plot.Sunburst", [], props => {
  const rows = computed(() => partitionHierarchy(props.data, props.rootKey));
  const levels = computed(() => rows().reduce((n,r) => Math.max(n,r.depth+1), 1));
  return <Interactive control={props} rows={rows()} describe={i => {
    const row = rows()[i];
    return row.label + " · " + short(row.value) + " · " + +((row.end-row.start)*100).toFixed(1) + "%";
  }} pick={(p,box) => {
    const x = p.x - box.width/2, y = p.y - box.height/2;
    const fraction = (Math.atan2(x,-y) / tau + 1) % 1;
    const depth = Math.floor((Math.hypot(x,y)/radius(box) - .19) / .81 * levels());
    return rows().findIndex(r => r.depth === depth && r.start <= fraction && fraction < r.end);
  }} draw={(cx,box,index) => {
    const x = box.width/2, y = box.height/2, step = radius(box)*.81/levels();
    rows().forEach((r,i) => {
      const ring = radius(box)*.19 + step*(r.depth+.5), angle = tau*(r.start+r.end)/2 - Math.PI/2;
      const pad = Math.min(.01,(r.end-r.start)*.2);
      cx.beginPath(); cx.strokeStyle = r.color ?? paint(r.branch);
      cx.lineWidth = Math.max(.5, step-2);
      cx.globalAlpha = i === index ? 1 : Math.max(.36, .94 - r.depth*.17);
      cx.arc(x,y,ring,tau*r.start-Math.PI/2+pad,tau*r.end-Math.PI/2-pad); cx.stroke(); cx.globalAlpha = 1;
      const w = Math.min(step*.85, tau*ring*(r.end-r.start)*.72, 94);
      if (w < 24 || step < 20) return;
      const px = x + ring*Math.cos(angle), py = y + ring*Math.sin(angle);
      cx.fillStyle = token("card"); cx.beginPath(); cx.roundRect(px-w/2,py-9,w,18,5); cx.fill();
      text(cx,r.label,px,py,w-3,"center",token("foreground"));
    });
  }} />;
});

export const CirclePackingPlot = defineStyledComponent<HierarchyPlotProps>("plot.CirclePacking", [], props => {
  const rows = computed(() => packHierarchy(props.data, props.rootKey));
  return <Interactive control={props} rows={rows()} describe={i => rows()[i].label + " · " + short(rows()[i].value)}
    pick={(p,box) => rows().findLastIndex(r =>
      Math.hypot((p.x-box.width/2)/radius(box)-r.x, (p.y-box.height/2)/radius(box)-r.y) <= r.r)}
    draw={(cx,box,index) => rows().forEach((r,i) => {
      const x = box.width/2 + r.x*radius(box), y = box.height/2 + r.y*radius(box), size = r.r*radius(box);
      const color = r.color ?? paint(r.branch);
      cx.globalAlpha = i === index ? .54 : r.children.length ? .09 : .27;
      point(cx,x,y,size,color); cx.globalAlpha = 1; cx.lineWidth = i === index ? 2.5 : 1;
      cx.strokeStyle = color; cx.stroke();
      if (!r.children.length && size > 13) {
        text(cx, r.label, x, size > 22 ? y-7 : y, size*1.75, "center", token("foreground"));
        if (size > 22) text(cx, short(r.value),x,y+8,size*1.58);
      }
    })} />;
});

export interface WordCloudPlotProps extends LinkedPlotProps { data: readonly ValueDatum[] }
export const WordCloudPlot = defineStyledComponent<WordCloudPlotProps>("plot.WordCloud", [], props => {
  const rows = computed(() => props.data.filter(r => r.label.trim() && isReading(r.value) && r.value > 0));
  let boxes: WordBox[] = [], lastWidth = -1, lastHeight = -1;
  let previous: readonly ValueDatum[] | undefined;
  const font = (size: number) => "bold " + size + "px sans-serif";
  return <Interactive control={props} rows={rows()} describe={i => rows()[i].label + " · " + short(rows()[i].value!)}
    pick={p => boxes.find(b => Math.abs(p.x-b.x)*2 < b.w && Math.abs(p.y-b.y)*2 < b.h)?.index ?? -1}
    draw={(cx,size,index) => {
      const current = rows();
      if (previous !== current || lastWidth !== size.width || lastHeight !== size.height) {
        boxes = wordLayout(current, size.width, size.height, (word,fontSize) => {
          cx.font = font(fontSize);
          return cx.measureText(word).width;
        });
        previous = current; lastWidth = size.width; lastHeight = size.height;
      }
      for (const b of boxes) {
        const row = current[b.index];
        cx.globalAlpha = index < 0 || index === b.index ? 1 : .72;
        text(cx, row.label,b.x,b.y,b.w-5,"center",row.color ?? paint(b.index),font(b.size));
      }
      cx.globalAlpha = 1;
    }} />;
});
