import { parseGridCellID } from "./framework/ui/grid-semantics";
import type { Origin, Branch } from "./probes";

interface Box { x: number; y: number; width: number; height: number }
export interface StyleEntry { key: string; value: string }
export interface Sample extends Box {
  source: Branch;
  id: string;
  name: string;
  role: string;
  state: string;
  style: StyleEntry[];
}
export interface Node extends Origin, Box {
  key: string;
  parent: string;
  children: string[];
  id: string;
  name: string;
  role: string;
  state: string;
  style: StyleEntry[];
  measured: boolean;
}
export interface Line { node: Node; depth: number; expanded: boolean; count: number }

function enclose(a: Box, b: Box) {
  if (!a.width) return { x: b.x, y: b.y, width: b.width, height: b.height };
  const x = Math.min(a.x, b.x), y = Math.min(a.y, b.y);
  return { x, y, width: Math.max(a.x + a.width, b.x + b.width) - x,
    height: Math.max(a.y + a.height, b.y + b.height) - y };
}

// Reconstruct live ownership from providers, independent of overlapping rectangles.
// Only the business row is synthetic. Fixed columns share its stable semantic key.
export function buildTree(samples: Sample[]) {
  const nodes = new Map<string, Node>();
  function add(key: string, parent: string, source: Origin, id = "") {
    const node: Node = { key, parent, children: [], kind: source.kind, path: source.path, site: source.site,
      line: source.line, owner: source.owner, id, name: "", role: "component", state: "", style: [],
      x: 0, y: 0, width: 0, height: 0, measured: false };
    nodes.set(key, node);
    nodes.get(parent)?.children.push(key);
    return node;
  }
  function visit(source: Branch): Node {
    const key = String(source.uid);
    const existing = nodes.get(key);
    if (existing) return existing;
    const parent = source.parent ? visit(source.parent).key : "";
    const sample = byId.get(source.uid);
    const cell = sample && parseGridCellID(sample.id);
    let container = parent;
    if (cell) {
      container = "row-" + parent + "-" + JSON.stringify([cell.grid, cell.row]);
      if (!nodes.has(container)) {
        const row = add(container, parent, { ...source, kind: "Row" });
        row.name = cell.row;
        row.role = "row";
      }
    }
    const node = add(key, container, source, source.label);
    if (sample) {
      const { source: _, ...fields } = sample;
      Object.assign(node, fields, { measured: true });
    }
    return node;
  }
  const byId = new Map(samples.map(sample => [sample.source.uid, sample]));
  for (const sample of samples) visit(sample.source);
  for (const node of [...nodes.values()].reverse()) {
    const parent = nodes.get(node.parent);
    if (parent && !parent.measured) Object.assign(parent, enclose(parent, node));
  }
  return nodes;
}

export function ancestors(nodes: Map<string, Node>, key: string) {
  const path: string[] = [];
  for (let id = nodes.get(key)?.parent; id; id = nodes.get(id)?.parent) path.push(id);
  return path.reverse();
}

export function project(nodes: Map<string, Node>, query: string, expanded: Set<string>, compact: boolean, selected: string,
  roleName: (node: Node) => string) {
  const filter = query.trim().toLowerCase();
  const keep = new Set<string>();
  let hits = 0;
  if (filter) for (const node of nodes.values()) {
    if (![node.kind, node.owner, node.id, node.name, node.role, roleName(node)].join(" ").toLowerCase().includes(filter)) continue;
    hits++;
    keep.add(node.key);
    for (const key of ancestors(nodes, node.key)) keep.add(key);
  }
  const lines: Line[] = [];
  function childrenOf(key: string): string[] {
    const node = nodes.get(key)!;
    if (filter) return node.children.filter(child => keep.has(child));
    if (!compact) return node.children;
    return node.children.flatMap(child => {
      const entry = nodes.get(child)!;
      return entry.measured && !entry.id && !entry.name && entry.kind === "View" && child !== selected
        ? childrenOf(child) : [child];
    });
  }
  function append(key: string, depth: number) {
    if (filter && !keep.has(key)) return;
    const node = nodes.get(key)!;
    const open = !!filter || expanded.has(key);
    const children = childrenOf(key);
    lines.push({ node, depth, expanded: open, count: children.length });
    if (open) for (const child of children) append(child, depth + 1);
  }
  for (const node of nodes.values()) if (!node.parent) append(node.key, 0);
  return { lines, hits };
}
