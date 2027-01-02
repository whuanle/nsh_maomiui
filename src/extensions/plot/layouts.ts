import type { PlotCategory } from "./analysis";
import type { ValueDatum } from "./statistics";

export interface HierarchyDatum extends PlotCategory {
  value?: number;
  color?: string;
  children?: readonly HierarchyDatum[];
}
interface TreeRow extends PlotCategory {
  color?: string;
  value: number;
  depth: number;
  branch: number;
  start: number;
  end: number;
  children: TreeRow[];
}

/** Leaf weights are authoritative. Parent totals are derived, never counted twice. */
export function partitionHierarchy(data: readonly HierarchyDatum[], rootKey?: string | null) {
  const seen = new Set<string>();
  let root: TreeRow | undefined;
  function visit(node: HierarchyDatum): TreeRow {
    if (seen.has(node.key)) throw new RangeError("Hierarchy keys must be unique");
    seen.add(node.key);
    const children = node.children?.map(visit).filter(c => c.value > 0) ?? [];
    const value = node.children?.length ? children.reduce((n,c) => n + c.value, 0) :
      Number.isFinite(node.value) ? Math.max(0, node.value!) : 0;
    const row = { key: node.key, label: node.label, color: node.color, children, value,
      depth: 0, branch: 0, start: 0, end: 0 };
    if (node.key === rootKey) root = row;
    return row;
  }
  const all = data.map(visit).filter(r => r.value > 0);
  const roots = root && root.value > 0 ? root.children.length ? root.children : [root] : all;
  const rows: TreeRow[] = [];
  function split(group: TreeRow[], start: number, end: number, depth: number, branch?: number) {
    const sum = group.reduce((n,c) => n + c.value, 0);
    let left = start;
    group.forEach((c,i) => {
      c.start = left; c.end = i === group.length - 1 ? end : left + c.value / sum * (end - start);
      c.depth = depth; c.branch = branch ?? i;
      rows.push(c);
      split(c.children, c.start, c.end, depth + 1, c.branch);
      left = c.end;
    });
  }
  split(roots, 0, 1, 0);
  return rows;
}

interface Disk { x: number; y: number; r: number; row: TreeRow; children: Disk[] }

/** Pack siblings into non-intersecting disks. All leaves share a single value-to-area scale. */
export function packHierarchy(data: readonly HierarchyDatum[], rootKey?: string | null) {
  const rows = partitionHierarchy(data, rootKey);
  function group(nodes: TreeRow[]): { r: number; children: Disk[] } {
    const children = nodes.map(row => ({ row, x: 0, y: 0, ...(row.children.length
      ? group(row.children) : { r: Math.sqrt(row.value), children: [] as Disk[] }) }));
    children.sort((a,b) => b.r - a.r);
    const placed: Disk[] = [];
    let edge = 0;
    for (const c of children) {
      if (placed.length) {
        // A tangent to the rightmost disk is also the safe fallback for very large groups.
        c.x = edge + c.r;
        let best = c.x;
        if (placed.length < 60) for (const anchor of placed) {
          for (let k = 0; k < 32; k++) {
            const t = k * Math.PI / 16, distance = (anchor.r + c.r) * 1.025;
            const x = anchor.x + Math.cos(t) * distance, y = anchor.y + Math.sin(t) * distance;
            const score = Math.hypot(x,y);
            if (score >= best || placed.some(d => Math.hypot(d.x - x, d.y - y) < (c.r + d.r) * 1.01)) continue;
            best = score; c.x = x; c.y = y;
          }
        }
      }
      placed.push(c);
      edge = Math.max(edge, c.x + c.r);
    }
    if (!children.length) return { r: 0, children };
    let left = Infinity, top = Infinity, bottom = -Infinity;
    for (const c of children) {
      left = Math.min(left,c.x-c.r); top = Math.min(top,c.y-c.r); bottom = Math.max(bottom,c.y+c.r);
    }
    let radius = 0;
    for (const c of children) {
      c.x -= (left + edge) / 2; c.y -= (top + bottom) / 2;
      radius = Math.max(radius, Math.hypot(c.x,c.y) + c.r);
    }
    return { r: radius * 1.04, children };
  }
  const outer = group(rows.filter(row => !row.depth));
  const result: (TreeRow & { x: number; y: number; r: number })[] = [];
  function flatten(children: Disk[], x: number, y: number) {
    for (const c of children) {
      result.push({ ...c.row, x: (x+c.x)/outer.r, y: (y+c.y)/outer.r, r: c.r/outer.r });
      flatten(c.children, x+c.x, y+c.y);
    }
  }
  flatten(outer.children, 0, 0);
  return result;
}

export interface WordBox { x: number; y: number; w: number; h: number; size: number; index: number }

/** Deterministic spiral placement. Omitted words remain reachable in the keyboard readout. */
export function wordLayout(rows: readonly ValueDatum[], width: number, height: number,
  measure: (label: string, size: number) => number) {
  const order = rows.map((r,i) => ({ i, v: r.value ?? 0 })).filter(r => r.v > 0 && Number.isFinite(r.v))
    .sort((a,b) => b.v - a.v);
  const boxes: WordBox[] = [];
  const words = order.slice(0,160).map(({i,v}) => ({
    i, preferred: Math.round(11 + Math.min(width/10, height/5, 48) * Math.sqrt(v/order[0].v)),
  }));
  const area = words.reduce((total,{i,preferred}) =>
    total + (measure(rows[i].label,preferred)+8) * (preferred*1.18+4), 0);
  const fit = Math.min(1, Math.sqrt(width*height*.43 / Math.max(1, area)));
  for (const {i,preferred} of words) {
    let size = Math.round(preferred*fit);
    size = Math.max(10, Math.floor(size * Math.min(1, (width - 8) / Math.max(1,measure(rows[i].label, size)))));
    const w = measure(rows[i].label,size) + 8, h = size * 1.18 + 4;
    if (w > width || h > height) continue;
    for (let n = 0; n < 660; n++) {
      const t = n * .32, r = n / 660;
      const x = width / 2 * (1 + r * Math.cos(t)), y = height / 2 * (1 + r * Math.sin(t));
      if (x < w/2 || x > width-w/2 || y < h/2 || y > height-h/2) continue;
      if (boxes.some(b => Math.abs(x-b.x)*2 < w+b.w && Math.abs(y-b.y)*2 < h+b.h)) continue;
      boxes.push({ x,y,w,h,size,index:i }); break;
    }
  }
  return boxes;
}
