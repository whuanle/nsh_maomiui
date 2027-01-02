import { computed, token, type CanvasSize, type Point } from "nsh";
import { defineStyledComponent } from "maomi-ui";
import { isReading, type PlotCategory } from "./analysis";
import { forceLayout, layeredLayout, traceNetwork, type NetworkTrace, flowLayout, treeLayout, type GraphEdge, type TreeDatum, type TreeLayout } from "./graphLayout";
import { clamp, Interactive, line, paint, point, short, text, type LinkedPlotProps, type Pen } from "./frame";

interface NodeBox extends Point { w: number; h: number }
function nodeAt(boxes: NodeBox[], p: Point) {
  return boxes.findLastIndex(b => Math.abs(p.x-b.x) <= b.w/2+3 && Math.abs(p.y-b.y) <= b.h/2+3);
}
function node(cx: Pen, box: NodeBox, label: string, color: string, active: boolean, root = false) {
  const {x,y,w,h} = box;
  cx.fillStyle = token("card"); cx.strokeStyle = active ? token("foreground") : color;
  cx.lineWidth = active ? 2.5 : 1.4;
  cx.beginPath(); cx.roundRect(x-w/2,y-h/2,w,h,Math.min(7,h/3)); cx.fill(); cx.stroke();
  if (root || active) { cx.globalAlpha = .14; cx.fillStyle = color; cx.fill(); cx.globalAlpha = 1; }
  const font = root || active ? "bold 12px sans-serif" : "12px sans-serif";
  cx.font = font;
  let visible = label;
  if (cx.measureText(label).width > w-7) {
    const chars = Array.from(label);
    while (chars.length > 1 && cx.measureText(chars.join("") + "…").width > w-7) chars.pop();
    visible = chars.join("") + "…";
  }
  text(cx,visible,x,y,w-7,"center",token("foreground"),font);
}

export interface TreePlotProps extends LinkedPlotProps {
  root: TreeDatum;
  collapsed?: readonly string[];
  /** Parents toggle when activated. The caller owns the collapsed keys. */
  onCollapsedChange?: (keys: string[]) => void;
}
function treeView(props: TreePlotProps, mode: TreeLayout) {
  const rows = computed(() => treeLayout(props.root,mode,props.collapsed));
  const indent = mode === "indented", vertical = mode === "organization", fish = mode === "fishbone";
  function boxes(size: CanvasSize) {
    const depth = rows().reduce((m,r) => Math.max(m,r.depth),1);
    const across = mode === "mindmap" ? 2*depth + 1 : vertical ? rows()[0].leaves :
      fish ? rows()[0].children.length+1 : depth+1;
    const width = Math.max(18, Math.min(110, size.width / across - 8));
    const h = Math.min(31, Math.max(12, size.height/(indent ? rows().length : vertical ? depth+1 : rows()[0].leaves)-6));
    // Within a fishbone branch siblings share a fraction of a single column.
    const span = size.width - width - 12;
    const branchWidth = .76 * span / (Math.ceil(rows()[0].children.length / 2) + .48);
    return rows().map(r => {
      if (indent) {
        const left = 12 + r.depth*Math.min(27, size.width/(depth+5));
        const w = Math.min(170, size.width-left-6);
        return { x:left+w/2, y:h/2+5+r.y*(size.height-h-10), w,h };
      }
      if (vertical) return { x:6+r.x*(size.width-12), y:h/2+6+r.y*(size.height-h-12), w:width,h };
      const w = fish && r.depth > 1
        ? Math.max(10, Math.min(width * .78, branchWidth / rows()[rows()[0].children[r.branch]].leaves - 5))
        : width;
      return { x:width/2+6+r.x*(size.width-width-12), y:h/2+6+r.y*(size.height-h-12), w,h };
    });
  }
  function select(key: string) {
    const row = rows().find(r => r.key === key);
    if (row && (row.folded || row.children.length)) {
      const ids = props.collapsed ?? [];
      props.onCollapsedChange?.(row.folded ? ids.filter(k => k !== key) : [...ids,key]);
    }
    props.onSelect?.(key);
  }
  return <Interactive control={{ ...props, onSelect: props.onCollapsedChange ? select : props.onSelect }} rows={rows()}
    pick={(p,size) => nodeAt(boxes(size),p)}
    describe={i => {
      const path: string[] = [];
      for (let k=i;k>=0;k=rows()[k].parent) path.unshift(rows()[k].label);
      return path.join(" › ");
    }}
    draw={(cx,size,active) => {
      const coords = boxes(size);
      if (fish) line(cx,5,size.height/2,coords[0].x,size.height/2,paint(0),3);
      rows().forEach((r,i) => {
        if (i === 0) return;
        const src = coords[r.parent], dst = coords[i], color = paint(r.branch);
        cx.strokeStyle = color; cx.lineWidth = active === i ? 2.8 : 1.6; cx.beginPath();
        if (indent) {
          cx.moveTo(src.x-src.w/2+10,src.y); cx.lineTo(src.x-src.w/2+10,dst.y); cx.lineTo(dst.x,dst.y);
        } else if (fish) {
          if (r.depth === 1) cx.moveTo(Math.min(coords[0].x,dst.x+dst.w*.7),size.height/2);
          else cx.moveTo(src.x,src.y);
          cx.lineTo(dst.x,dst.y);
        } else if (mode === "mindmap") {
          const m = (src.x+dst.x)/2;
          cx.moveTo(src.x,src.y); cx.bezierCurveTo(m,src.y,m,dst.y,dst.x,dst.y);
        } else if (vertical) {
          const m = (src.y+dst.y)/2;
          cx.moveTo(src.x,src.y); cx.lineTo(src.x,m); cx.lineTo(dst.x,m); cx.lineTo(dst.x,dst.y);
        } else {
          cx.moveTo(src.x,src.y); cx.lineTo(src.x,dst.y); cx.lineTo(dst.x,dst.y);
        }
        cx.stroke();
      });
      rows().forEach((r,i) => {
        const label = (r.folded ? "+ " : "") + r.label;
        const box = coords[i], color = paint(Math.max(0,r.branch));
        if (mode === "dendrogram" && i !== active && r.children.length) {
          point(cx,box.x,box.y,4,color);
          cx.font = "11px sans-serif";
          const w = Math.min(box.w, cx.measureText(label).width + 8);
          const y = box.y > 23 ? box.y - 14 : box.y + 14;
          cx.fillStyle = token("card");
          cx.fillRect(box.x - w/2, y - 7, w, 14);
          text(cx,label,box.x,y,w-4,"center",token("foreground"));
        } else node(cx,box,label,color,i === active,!i);
      });
    }} />;
}

export const MindMapPlot = defineStyledComponent<TreePlotProps>("plot.MindMap", [], p => treeView(p,"mindmap"));
export const OrganizationPlot = defineStyledComponent<TreePlotProps>("plot.Organization", [], p => treeView(p,"organization"));
export const DendrogramPlot = defineStyledComponent<TreePlotProps>("plot.Dendrogram", [], p => treeView(p,"dendrogram"));
export const IndentedTreePlot = defineStyledComponent<TreePlotProps>("plot.IndentedTree", [], p => treeView(p,"indented"));
export const FishbonePlot = defineStyledComponent<TreePlotProps>("plot.Fishbone", [], p => treeView(p,"fishbone"));

export interface FlowPlotProps extends LinkedPlotProps {
  nodes: readonly PlotCategory[];
  edges: readonly GraphEdge[];
  direction?: "right" | "down";
}
function flowView(props: FlowPlotProps, weighted: boolean) {
  const layout = computed(() => flowLayout(props.nodes,props.edges));
  const vertical = () => props.direction === "down";
  function boxes(size: CanvasSize) {
    const levels = new Set(layout().points.map(p => p.x)).size;
    const width = Math.min(94, Math.max(24, size.width/(vertical() ? props.nodes.length/2 : levels)*.72));
    const height = Math.min(34, Math.max(18,size.height/levels*.56));
    return layout().points.map(p => ({
      x: width/2+5+(vertical() ? p.y : p.x)*(size.width-width-10),
      y: height/2+6+(vertical() ? p.x : p.y)*(size.height-height-12), w:width, h:height,
    }));
  }
  return <Interactive control={props} rows={props.nodes} pick={(p,box) => nodeAt(boxes(box),p)}
    describe={i => {
      const routes = layout().lines.filter(l => l.a === i).map(l => props.nodes[l.b].label +
        (weighted && l.weight != null ? " " + short(l.weight) : ""));
      return [props.nodes[i].label,...routes].join(" → ");
    }}
    draw={(cx,box,index) => {
      const positions = boxes(box);
      const max = layout().lines.reduce((n,l) => Math.max(n,Number.isFinite(l.weight) ? l.weight! : 0),1);
      for (const {a,b,weight} of layout().lines) {
        const start = positions[a], end = positions[b], down = vertical();
        const x = end.x - (down ? 0 : end.w/2+1), y = end.y - (down ? end.h/2+1 : 0);
        const sx = start.x+(down ? 0 : start.w/2), sy = start.y+(down ? start.h/2 : 0);
        const mx = (sx+x)/2, my = (sy+y)/2, color = paint(a);
        cx.strokeStyle = color; cx.fillStyle = color;
        cx.lineWidth = weighted && weight != null && Number.isFinite(weight) ? 1.2+5*Math.sqrt(Math.max(0,weight)/max) : 1.6;
        cx.globalAlpha = index < 0 || a === index || b === index ? .92 : .24;
        cx.beginPath(); cx.moveTo(sx,sy);
        if (down) cx.bezierCurveTo(sx,my,x,my,x,y-5);
        else cx.bezierCurveTo(mx,sy,mx,y,x-5,y);
        cx.stroke();
        cx.beginPath(); cx.moveTo(x,y);
        cx.lineTo(x-(down ? 5 : 9),y-(down ? 9 : 5)); cx.lineTo(x+(down ? 5 : -9),y+(down ? -9 : 5)); cx.closePath(); cx.fill();
        if (weighted && weight != null && Number.isFinite(weight)) {
          cx.fillStyle = token("card"); cx.fillRect(mx-14,my-8,28,16);
          text(cx,short(weight),mx,my,27,"center",token("foreground"));
        }
        cx.globalAlpha = 1;
      }
      positions.forEach((p,i) => node(cx,p,props.nodes[i].label,paint(i),index === i));
    }} />;
}
export const FlowPlot = defineStyledComponent<FlowPlotProps>("plot.Flow", [], p => flowView(p,false));
export const FlowDirectionPlot = defineStyledComponent<FlowPlotProps>("plot.FlowDirection", [], p => flowView(p,true));

function layerFrame(graph: ReturnType<typeof layeredLayout>, size: CanvasSize) {
  const margin = graph.cycles.length ? 26 : 6;
  const span = Math.max(1,size.width-margin*2);
  const w = Math.min(112,span/Math.max(1,graph.levels)*.72);
  const h = Math.min(35,size.height/graph.lanes*.7);
  const project = (p: Point) => ({x:margin+w/2+(span-w)*p.x, y:p.y*size.height});
  return {project,boxes:graph.points.map(p => ({...project(p),w,h}))};
}

export interface NetworkDatum extends PlotCategory { x?: number; y?: number; value?: number }
export interface NetworkEdge { from: string; to: string; weight?: number }
export interface NetworkPlotProps extends LinkedPlotProps {
  nodes: readonly NetworkDatum[];
  edges: readonly NetworkEdge[];
  directed?: boolean;
  layout?: "circle" | "force" | "layered";
  /** Highlight reachable nodes from the hovered or selected node. */
  trace?: NetworkTrace;
  describe?: (node: NetworkDatum) => string;
}
export const NetworkPlot = defineStyledComponent<NetworkPlotProps>("plot.Network", [], props => {
  const ids = computed(() => new Map(props.nodes.map((n, i) => [n.key, i])));
  const layers = computed(() => props.layout === "layered" ? layeredLayout(props.nodes,props.edges) : null);
  const forces = computed(() => props.layout === "force" ? forceLayout(props.nodes, props.edges) : null);
  const position = (index: number, box: CanvasSize) => {
    const node = props.nodes[index], angle = index * 2 * Math.PI / props.nodes.length - Math.PI / 2;
    const x = forces()?.[index].x ?? (isReading(node.x) ? clamp(node.x, 0, 1) : (1 + Math.cos(angle)) / 2);
    const y = forces()?.[index].y ?? (isReading(node.y) ? clamp(node.y, 0, 1) : (1 + Math.sin(angle)) / 2);
    return { x: 30 + Math.max(1, box.width - 60) * x, y: 17 + (box.height - 52) * y };
  };
  return <Interactive control={props} rows={props.nodes}
    describe={i => props.describe?.(props.nodes[i]) ?? props.nodes[i].label + " · " + (props.nodes[i].value ?? "—")}
    pick={(p, size) => {
      const graph = layers();
      if (graph) return nodeAt(layerFrame(graph,size).boxes,p);
      let hit = -1, distance = 24;
      props.nodes.forEach((_, i) => {
        const n = position(i, size), delta = Math.hypot(n.x - p.x, n.y - p.y);
        if (delta < distance) { distance = delta; hit = i; }
      });
      return hit;
    }}
    draw={(cx, box, index) => {
      const current = props.nodes[index]?.key;
      const reach = current !== undefined && props.trace
        ? new Set(traceNetwork(props.nodes,props.edges,current,props.trace)) : null;
      const active = (a: string,b: string) => current === a || current === b
        ? (!reach || (reach.has(a) && reach.has(b)))
        : !!reach && props.trace !== "neighbors" && reach.has(a) && reach.has(b);
      const graph = layers();
      if (graph) {
        const {boxes,project} = layerFrame(graph,box);
        for (const {a,b,weight,via} of graph.lines) {
          const src = boxes[a], dst = boxes[b], loop = src.x === dst.x;
          const hit = active(props.nodes[a].key,props.nodes[b].key);
          const color = loop ? paint(4) : hit ? paint(0) : token("muted-foreground");
          cx.globalAlpha = current !== undefined && !hit ? .2 : hit ? 1 : .72;
          cx.strokeStyle = color;
          cx.lineWidth = isReading(weight) ? clamp(Math.sqrt(Math.max(0,weight)),1,5) : hit ? 2.3 : 1.45;
          const sign = loop && src.y <= dst.y ? -1 : 1;
          const x = dst.x - sign*dst.w/2, y = dst.y + (a===b ? dst.h/4 : 0);
          cx.beginPath();
          if (loop) {
            const arc = x - sign*(a===b ? 29 : 22);
            cx.moveTo(x,src.y-(a===b ? src.h/4 : 0));
            cx.bezierCurveTo(arc,src.y-(a===b ? src.h/2 : 0),arc,y,x,y);
          } else {
            let px = src.x+src.w/2, py = src.y;
            cx.moveTo(px,py);
            for (const end of [...via.map(project),{x,y}]) {
              const mid = (px+end.x)/2;
              cx.bezierCurveTo(mid,py,mid,end.y,end.x,end.y);
              px = end.x; py = end.y;
            }
          }
          cx.stroke();
          if (props.directed) for (const dy of [-3.5,3.5]) line(cx,x,y,x-sign*6,y+dy,color,1.8);
        }
        const loops = new Set(graph.cycles.flat());
        props.nodes.forEach((item,i) => {
          cx.globalAlpha = reach && !reach.has(item.key) ? .42 : 1;
          node(cx,boxes[i],item.label,paint(loops.has(i) ? 4 : 0),i===index);
        });
        cx.globalAlpha = 1;
        return;
      }
      for (const edge of props.edges) {
        const a = ids().get(edge.from), b = ids().get(edge.to);
        if (a === undefined || b === undefined || a === b) continue;
        const start = position(a, box), end = position(b, box);
        const theta = Math.atan2(end.y - start.y, end.x - start.x);
        const color = active(edge.from,edge.to) ? paint(0) : token("muted-foreground");
        cx.globalAlpha = current !== undefined && !active(edge.from,edge.to) ? .22 : .85;
        const width = isReading(edge.weight) ? clamp(Math.sqrt(Math.max(0, edge.weight)), 1, 5) : 1.5;
        const x = end.x - 14 * Math.cos(theta), y = end.y - 14 * Math.sin(theta);
        line(cx, start.x, start.y, x, y, color, width);
        if (props.directed) for (const delta of [-.55, .55]) line(cx, x, y, x - 8 * Math.cos(theta + delta),
          y - 8 * Math.sin(theta + delta), color, 2);
      }
      cx.globalAlpha = 1;
      props.nodes.forEach((node, i) => {
        cx.globalAlpha = reach && !reach.has(node.key) ? .4 : 1;
        const p = position(i, box);
        if (index === i) point(cx, p.x, p.y, 16, token("foreground"));
        point(cx, p.x, p.y, 13, token("card"));
        point(cx, p.x, p.y, 10, paint(i));
        text(cx, node.label, p.x, p.y + 24, 60, "center", token("foreground"));
      });
      cx.globalAlpha = 1;
    }} />;
});
