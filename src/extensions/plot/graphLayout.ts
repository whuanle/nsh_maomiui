import type { PlotCategory } from "./analysis";

export interface TreeDatum extends PlotCategory { children?: readonly TreeDatum[] }
export type TreeLayout = "mindmap" | "indented" | "organization" | "dendrogram" | "fishbone";
interface TreeNode extends PlotCategory {
  parent: number; depth: number; branch: number; children: number[];
  x: number; y: number; leaves: number; folded: boolean;
}

/** Compute normalized node centers. Each subtree owns a contiguous range of leaf slots. */
export function treeLayout(root: TreeDatum, layout: TreeLayout, collapsed: readonly string[] = []) {
  const keys = new Set<string>(), rows: TreeNode[] = [];
  let depth = 0;
  function visit(item: TreeDatum, parent: number, level: number, branch: number): number {
    if (keys.has(item.key)) throw new RangeError("Tree keys must be unique");
    keys.add(item.key);
    const i = rows.length;
    depth = Math.max(depth, level);
    const folded = !!item.children?.length && collapsed.includes(item.key);
    const row: TreeNode = { key: item.key, label: item.label, parent, depth: level, branch, folded,
      x: .5, y: .5, leaves: 1, children: [] };
    rows.push(row);
    if (!folded && item.children?.length) {
      row.children = item.children.map((c,n) => visit(c,i,level+1,level ? branch : n));
      row.leaves = row.children.reduce((sum,k) => sum + rows[k].leaves, 0);
    }
    return i;
  }
  visit(root,-1,0,-1);
  if (!depth) return rows;
  const branches = rows[0].children;
  function place(i: number, start: number, span: number, side: number) {
    const r = rows[i], fraction = r.depth / depth, center = start + span/2;
    if (layout === "indented") {
      r.x = fraction; r.y = i / (rows.length - 1);
    } else if (layout === "organization") {
      r.x = center; r.y = fraction;
    } else if (layout === "mindmap") {
      r.x = .5 + side*fraction*.5; r.y = center;
    } else if (layout === "fishbone") {
      if (r.depth === 0) { r.x = 1; r.y = .5; }
      else {
        const columns = Math.ceil(branches.length/2);
        const column = Math.floor(r.branch/2);
        r.x = (column + .04 + .27*(1-fraction) + .76*center) / (columns+.48);
        r.y = .5 + (r.branch % 2 ? 1 : -1) * (.16 + .34*fraction);
      }
    } else {
      r.x = r.children.length ? fraction : 1;
      r.y = center;
    }
    for (const k of r.children) {
      const part = span*rows[k].leaves/r.leaves;
      place(k,start,part,side);
      start += part;
    }
  }
  if (layout === "mindmap") {
    for (const side of [-1,1]) {
      const ids = branches.filter((_,i) => i % 2 === (side === -1 ? 1 : 0));
      const sum = ids.reduce((s,i) => s+rows[i].leaves,0);
      let start = 0;
      for (const i of ids) { const part = rows[i].leaves/sum; place(i,start,part,side); start += part; }
    }
  } else if (layout === "fishbone") {
    rows[0].x = 1;
    for (const k of branches) place(k,0,1,1);
  } else place(0,0,1,1);
  return rows;
}

export interface GraphEdge { from: string; to: string; weight?: number }
function links(nodes: readonly PlotCategory[], edges: readonly GraphEdge[]) {
  const ids = new Map(nodes.map((n,i) => [n.key,i]));
  if (ids.size !== nodes.length) throw new RangeError("Graph keys must be unique");
  return edges.flatMap(edge => {
    const a = ids.get(edge.from), b = ids.get(edge.to);
    return a === undefined || b === undefined ? [] : [{ a,b,weight: edge.weight }];
  });
}

/** Longest path ranks put every dependency before its successor. */
export function flowLayout(nodes: readonly PlotCategory[], edges: readonly GraphEdge[]) {
  const lines = links(nodes, edges), incoming = nodes.map(() => 0);
  const after = nodes.map(() => [] as number[]), ranks = nodes.map(() => 0);
  for (const {a,b} of lines) { incoming[b]++; after[a].push(b); }
  const queue = nodes.map((_,i) => i).filter(i => incoming[i] === 0);
  for (let i = 0; i < queue.length; i++) {
    const a = queue[i];
    for (const b of after[a]) {
      ranks[b] = Math.max(ranks[b], ranks[a]+1);
      if (--incoming[b] === 0) queue.push(b);
    }
  }
  if (queue.length < nodes.length) throw new RangeError("Flow layouts require acyclic data. Use NetworkPlot for cycles.");
  const layers: number[][] = [];
  for (const i of queue) (layers[ranks[i]] ??= []).push(i);
  const points = nodes.map(() => ({x: .5,y: .5}));
  layers.forEach((group,level) => group.forEach((i,j) => {
    points[i] = { x: layers.length === 1 ? .5 : level/(layers.length-1), y: (j+.5)/group.length };
  }));
  return { points, lines };
}

/** Static, deterministic force layout for small networks, recomputed only when the input changes. */
export function forceLayout(nodes: readonly PlotCategory[], edges: readonly GraphEdge[]) {
  const n = nodes.length;
  if (n < 2) return nodes.map(() => ({x:.5,y:.5}));
  const lines = links(nodes,edges), k = Math.sqrt(1/n);
  const points = nodes.map((_,i) => ({ x: .5+.42*Math.cos(i*2*Math.PI/n), y: .5+.42*Math.sin(i*2*Math.PI/n) }));
  for (let pass = 0; pass < 70; pass++) {
    const shifts = points.map(p => ({ x: (.5-p.x)*.3, y: (.5-p.y)*.3 }));
    function apply(i: number, j: number, pull: boolean) {
      const dx = points[i].x-points[j].x, dy = points[i].y-points[j].y, dist = Math.max(.001,Math.hypot(dx,dy));
      const f = pull ? -dist/k : k*k/(dist*dist);
      shifts[i].x += dx*f; shifts[i].y += dy*f; shifts[j].x -= dx*f; shifts[j].y -= dy*f;
    }
    for (let i=0;i<n;i++) for (let j=0;j<i;j++) apply(i,j,false);
    for (const {a,b} of lines) apply(a,b,true);
    points.forEach((p,i) => {
      const {x,y} = shifts[i], scale = Math.min(1,(70-pass)/700/Math.max(.001, Math.hypot(x,y)));
      p.x += x*scale; p.y += y*scale;
    });
  }
  for (const axis of ["x","y"] as const) {
    const coords = points.map(p => p[axis]), lo = Math.min(...coords), span = Math.max(...coords)-lo;
    points.forEach(p => { p[axis] = span < 1e-6 ? .5 : (p[axis]-lo)/span; });
  }
  return points;
}

export type NetworkTrace = "upstream" | "downstream" | "neighbors";

/** Breadth-first reachability. Stop at one hop for a neighborhood, visit cycles once. */
export function traceNetwork(nodes: readonly PlotCategory[], edges: readonly GraphEdge[],
  key: string, direction: NetworkTrace) {
  const lines = links(nodes,edges);
  const start = nodes.findIndex(n => n.key === key);
  if (start < 0) return [];
  const routes = nodes.map(() => [] as number[]);
  for (const {a,b} of lines) {
    if (direction !== "upstream") routes[a].push(b);
    if (direction !== "downstream") routes[b].push(a);
  }
  const visit = [start], visited = new Set(visit);
  for (let i=0; i<visit.length && (i===0 || direction !== "neighbors"); i++) {
    for (const next of routes[visit[i]]) {
      if (visited.has(next)) continue;
      visited.add(next); visit.push(next);
    }
  }
  return visit.map(i => nodes[i].key);
}

/**
 * Collapse strongly connected components before assigning levels. Long edges
 * reserve a slot in every intermediate layer. Alternate forward/backward
 * barycenter sweeps to untangle fan-in and fan-out without mutating the input.
 */
export function layeredLayout(nodes: readonly PlotCategory[], edges: readonly GraphEdge[]) {
  const lines = links(nodes,edges), n = nodes.length;
  const incoming = nodes.map(() => [] as number[]), outgoing = nodes.map(() => [] as number[]);
  for (const {a,b} of lines) { outgoing[a].push(b); incoming[b].push(a); }
  const order: number[] = [], seen = new Set<number>();
  // Iterative postorder avoids a call stack proportional to the depth of a chain.
  for (let root=0; root<n; root++) {
    if (seen.has(root)) continue;
    const stack = [root];
    while (stack.length) {
      const v = stack.pop()!;
      if (v < 0) { order.push(~v); continue; }
      if (seen.has(v)) continue;
      seen.add(v); stack.push(~v);
      for (const w of outgoing[v]) if (!seen.has(w)) stack.push(w);
    }
  }
  const component = nodes.map(() => -1), groups: number[][] = [];
  for (const root of order.reverse()) {
    if (component[root] !== -1) continue;
    const id = groups.length, group = [root];
    groups.push(group); component[root] = id;
    for (let i=0; i<group.length; i++) for (const w of incoming[group[i]]) {
      if (component[w] === -1) { component[w] = id; group.push(w); }
    }
    group.sort((a,b) => a-b);
  }
  const ranks = groups.map(() => 0);
  // Component IDs in reverse finishing order form a topological ordering.
  groups.forEach((group,id) => {
    for (const v of group) for (const w of outgoing[v]) {
      if (component[w] !== id) ranks[component[w]] = Math.max(ranks[component[w]],ranks[id]+1);
    }
  });
  const layers: number[][] = [];
  for (let i=0; i<n; i++) (layers[ranks[component[i]]] ??= []).push(i);
  const prev = nodes.map(() => [] as number[]), next = nodes.map(() => [] as number[]);
  const routes = lines.map(({a,b,weight}) => {
    let v = a;
    const path: number[] = [];
    if (component[a] !== component[b]) {
      for (let j = ranks[component[a]]+1; j<ranks[component[b]]; j++) {
        const dummy = prev.length;
        prev.push([v]); next.push([]); next[v].push(dummy);
        path.push(dummy); layers[j].push(dummy); v = dummy;
      }
      next[v].push(b); prev[b].push(v);
    }
    return {a,b,weight,path};
  });
  const positions = prev.map(() => ({x:.5,y:.5}));
  function update(layer: number[], depth: number) {
    layer.forEach((id,i) => {
      positions[id].x = layers.length > 1 ? depth/(layers.length-1) : .5;
      positions[id].y = (i+.5)/layer.length;
    });
  }
  layers.forEach(update);
  for (let pass=0; pass<6; pass++) {
    const forward = pass%2 === 0, adjacent = forward ? prev : next;
    for (let s=1; s<layers.length; s++) {
      const depth = forward ? s : layers.length-1-s;
      const layer = layers[depth], scores = new Map<number,number>();
      for (const id of layer) {
        const nearby = adjacent[id];
        scores.set(id,nearby.length ? nearby.reduce((sum,k) => sum+positions[k].y,0)/nearby.length : positions[id].y);
      }
      layer.sort((a,b) => scores.get(a)! - scores.get(b)!);
      update(layer,depth);
    }
  }
  return { points:positions.slice(0,n), levels:layers.length, lanes:layers.reduce((s,r) => Math.max(s,r.length),1),
    cycles:groups.filter(g => g.length>1 || outgoing[g[0]].includes(g[0])),
    lines:routes.map(({a,b,weight,path}) => ({a,b,weight,via:path.map(i => positions[i])})) };
}
