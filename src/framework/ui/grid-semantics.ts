/** A public, non-sensitive business key. Never use the recycled row position. */
export interface GridCellIdentity {
  readonly grid: string;
  readonly row: string;
  readonly column: string;
}

const prefix = "maomi-cell:";

/** Used by the visible cell, test driver and external automation clients. */
export function gridCellID({ grid, row, column }: GridCellIdentity): string {
  const parts = [grid, row, column];
  if (parts.some(part => !part.trim())) throw new Error("Grid, row and column keys must be non-empty");
  // Same encoding as Uri.EscapeDataString, including reserved punctuation.
  return prefix + parts.map(part => encodeURIComponent(part)
    .replace(/[!'()*]/g, char => "%" + char.charCodeAt(0).toString(16).toUpperCase())).join(":");
}

export function parseGridCellID(id: string): GridCellIdentity | null {
  if (!id.startsWith(prefix)) return null;
  const parts = id.slice(prefix.length).split(":");
  if (parts.length !== 3) return null;
  try {
    const [grid, row, column] = parts.map(decodeURIComponent);
    const cell = { grid, row, column };
    return gridCellID(cell) === id ? cell : null;
  } catch {
    return null;
  }
}

/** A projection of the current window, not a reference to the application store. */
export interface SemanticTarget {
  readonly id: string;
  readonly name?: string;
  readonly role?: string;
  readonly disabled?: boolean;
  readonly hidden?: boolean;
}

export interface SemanticReference {
  readonly id: string;
  readonly revision: number;
}

type Match = { readonly status: "ok"; readonly ref: SemanticReference; readonly node: SemanticTarget }
  | { readonly status: "missing" | "ambiguous" | "hidden" | "incomplete" | "stale_ref" };

/**
 * One reader per window. A capture replaces the whole index. References are
 * local to the reader and expire even when a recycled node has the same ID.
 */
export function createSemanticReader() {
  let revision = 0;
  let partial = false;
  const index = new Map<string, Match>();
  function capture(nodes: Iterable<SemanticTarget>, options?: { truncated?: boolean }) {
    // Invalidate the previous capture even if the new source throws mid-read.
    index.clear();
    partial = true;
    ++revision;
    for (const item of nodes) {
      const { id, name, role, disabled, hidden } = item;
      if (!id) continue;
      if (index.has(id)) index.set(id, Object.freeze({ status: "ambiguous" as const }));
      else if (hidden) index.set(id, Object.freeze({ status: "hidden" as const }));
      else index.set(id, Object.freeze({
        status: "ok" as const, ref: Object.freeze({ id, revision }),
        node: Object.freeze({ id, name, role, disabled }),
      }));
    }
    partial = options?.truncated === true;
  }
  function find(id: string): Match {
    if (partial) return { status: "incomplete" };
    return index.get(id) ?? { status: "missing" };
  }
  function resolve(ref: SemanticReference): Match {
    const result = find(ref.id);
    return result.status === "ok" && result.ref === ref ? result : { status: "stale_ref" };
  }
  function row(grid: string, row: string, columns: readonly string[]) {
    if (!columns.length) throw new Error("Request at least one column");
    const cells: Record<string, SemanticTarget> = Object.create(null);
    for (const column of columns) {
      const result = find(gridCellID({ grid, row, column }));
      if (result.status !== "ok") return { status: result.status, column } as const;
      cells[column] = result.node;
    }
    return { status: "ok", cells } as const;
  }
  return { capture, find, resolve, row, clear: () => capture([]) };
}
