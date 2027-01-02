import { computed, signal, token, type CanvasSize } from "nsh";
import { defineStyledComponent, useI18n } from "maomi-ui";
import { clusterPoints, isReading, type PlotCoordinate } from "./analysis";
import type { ValueDatum } from "./statistics";
import { clamp, Interactive, line, paint, point, short, text, type LinkedPlotProps } from "./frame";

export interface MapDot extends ValueDatum {
  position: PlotCoordinate;
}
export interface DotMapProps extends LinkedPlotProps {
  data: readonly MapDot[];
  /** Offline polygons in [longitude, latitude] coordinates. */
  outlines?: readonly (readonly PlotCoordinate[])[];
  center?: PlotCoordinate;
  zoom?: number;
  labels?: boolean;
  /** Cluster within this many CSS pixels. Omit for individual markers. */
  clusterRadius?: number;
  onClusterSelect?: (members: readonly MapDot[], center: PlotCoordinate) => void;
}

function valid(p: PlotCoordinate) {
  return isReading(p[0]) && isReading(p[1]) && Math.abs(p[0]) <= 180 && Math.abs(p[1]) <= 90;
}

/** Local equirectangular projection shared by hit testing and the optional base layer. */
export const DotMap = defineStyledComponent<DotMapProps>("plot.DotMap", [], props => {
  const dots = computed(() => props.data.filter(d => valid(d.position) && isReading(d.value) && d.value >= 0));
  const outlines = computed(() => (props.outlines ?? []).filter(r => r.length >= 3 && r.every(valid)));
  const domain = computed(() => {
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity, max = 0;
    function include([x,y]: PlotCoordinate) {
      minX = Math.min(minX,x); maxX = Math.max(maxX,x); minY = Math.min(minY,y); maxY = Math.max(maxY,y);
    }
    dots().forEach(d => { include(d.position); max = Math.max(max,d.value!); });
    outlines().forEach(r => r.forEach(include));
    return { lon:(maxX+minX)/2, lat:(maxY+minY)/2, w:maxX-minX, h:maxY-minY, max };
  });
  const i18n = useI18n();
  const size = signal<CanvasSize>({width: 480, height: 240});
  function projection(box: CanvasSize) {
    const {lon,lat,w,h} = domain();
    const center = props.center && valid(props.center) ? props.center : [lon,lat];
    const ratio = Math.max(.01, Math.cos(lat*Math.PI/180));
    const scale = Math.min(Math.max(1,box.width-64)/Math.max(.00001,w*ratio),Math.max(1,box.height-56)/Math.max(.00001,h))
      * (isReading(props.zoom) ? clamp(props.zoom,.25,64) : 1);
    return ([x,y]: PlotCoordinate) => ({x: box.width/2+(x-center[0])*ratio*scale, y: box.height/2-(y-center[1])*scale});
  }
  const clusters = computed(() => {
    const radius = props.clusterRadius;
    if (!isReading(radius) || radius <= 0) return dots().map(dot => ({ ...dot, members: [dot] }));
    const xy = projection(size());
    const groups = clusterPoints(dots().map(dot => xy(dot.position)),radius);
    return groups.map(group => {
      const members = group.map(i => dots()[i]);
      if (members.length === 1) return { ...members[0], members };
      const total = members.reduce((sum,p) => sum + p.value!,0);
      const mean = (axis: number) => members.reduce((sum,p) => sum + p.position[axis],0) / members.length;
      return { key: "cluster:" + JSON.stringify(members.map(m => m.key)),
        label: members.length + (i18n.locale().startsWith("zh") ? " 个站点" : " sites"),
        position: [mean(0),mean(1)] as PlotCoordinate, members, value: total, color: paint(2) };
    });
  });
  const layout = computed(() => {
    const xy = projection(size()), max = domain().max || 1;
    const points = clusters().map((d,i) => ({ ...xy(d.position), i, r: d.members.length > 1 ?
      Math.min(26,13 + Math.log2(d.members.length)*2) : Math.max(2,Math.sqrt(d.value!/max)*19) }))
      .sort((a,b) => b.r-a.r);
    return {xy,points};
  });
  function activate(index: number) {
    const group = clusters()[index];
    if (group.members.length > 1) props.onClusterSelect?.(group.members,group.position);
    else if (props.selected !== group.key) props.onSelect?.(group.key);
  }
  return <Interactive control={props} rows={clusters()}
    onSize={next => { if (size().width !== next.width || size().height !== next.height) size.set(next); }}
    activate={props.onClusterSelect || props.onSelect ? activate : undefined}
    describe={i => {
      const row = clusters()[i];
      return row.label + " · " + short(row.value!) + " · " + (row.members.length > 1
        ? row.members.slice(0,4).map(m => m.label).join(", ") + (row.members.length > 4 ? " …" : "") : row.position.join(", "));
    }} pick={p => layout().points.findLast(d => Math.hypot(d.x-p.x,d.y-p.y) <= Math.max(d.r,7))?.i ?? -1}
    draw={(cx,box,active) => {
      const {xy,points} = layout();
      cx.save(); cx.beginPath(); cx.rect(0,0,box.width,box.height); cx.clip();
      cx.globalAlpha = .4;
      for (let x=0;x<box.width;x+=36) line(cx,x,0,x,box.height,token("border"));
      for (let y=0;y<box.height;y+=36) line(cx,0,y,box.width,y,token("border"));
      cx.globalAlpha = 1;
      for (const outline of outlines()) {
        cx.beginPath();
        outline.forEach((p,i) => { const {x,y} = xy(p); if (i) cx.lineTo(x,y); else cx.moveTo(x,y); });
        cx.closePath(); cx.fillStyle = token("muted"); cx.fill(); cx.lineWidth = 1.4;
        cx.strokeStyle = token("muted-foreground"); cx.stroke();
      }
      for (const {x,y,r,i} of points) {
        const dot = clusters()[i];
        cx.globalAlpha = active === i ? .96 : .68;
        point(cx,x,y,r,dot.color ?? paint(0)); cx.globalAlpha = 1;
        cx.strokeStyle = token(active === i ? "foreground" : "card"); cx.lineWidth = 2; cx.stroke();
        if (dot.members.length > 1) {
          point(cx,x,y,r-4,token("card"));
          text(cx,String(dot.members.length),x,y,r*1.55,"center",token("foreground"),"bold 12px sans-serif");
        }
      }
      if (props.labels !== false) {
        cx.font = "11px sans-serif";
        const placed: { x: number; y: number; w: number }[] = [];
        for (const {x,y,r,i} of [...points].sort((a,b) => Number(b.i===active)-Number(a.i===active))) {
          if (x < 0 || x > box.width || y < 0 || y > box.height) continue;
          const label = clusters()[i].members.length > 1 ? short(clusters()[i].value!) : clusters()[i].label, w = Math.min(105,cx.measureText(label).width+10,box.width);
          const px = clamp(x,w/2,box.width-w/2), py = y-r>21 ? y-r-11 : y+r+11;
          if (py+9 > box.height || placed.some(p => Math.abs(p.x-px)*2 < p.w+w && Math.abs(p.y-py)<19)) continue;
          placed.push({x:px,y:py,w});
          cx.fillStyle = token("card"); cx.beginPath(); cx.roundRect(px-w/2,py-9,w,18,5); cx.fill();
          text(cx,label,px,py,w-6,"center",token("foreground"));
        }
      }
      cx.restore();
    }} />;
});
