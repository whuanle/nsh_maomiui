import type { Bounds, Size } from "nsh";

/** Screen and frame coordinates are logical points, including on mixed-DPI desktops. */
export interface FloatingDisplay {
  id: string;
  visibleBounds: Bounds;
  primary?: boolean;
}

/** The collapsed frame, with its original work area for restoring edge distances. */
export interface FloatingAnchor extends Bounds {
  displayId?: string;
  workArea?: Bounds;
}

export interface FloatingPlacementOptions {
  /** Snap the entry to edges within this many points. True uses 16 points. */
  snap?: boolean | number;
  /** The expanded panel replaces the entry. Its frame never overwrites the anchor. */
  panelSize?: Size;
}

function validFrame(frame?: Bounds): frame is Bounds {
  return !!frame && Number.isFinite(frame.origin?.x) && Number.isFinite(frame.origin?.y)
    && Number.isFinite(frame.size?.width) && frame.size.width > 0
    && Number.isFinite(frame.size?.height) && frame.size.height > 0;
}

export function validFloatingAnchor(value: unknown): value is FloatingAnchor {
  const frame = value as FloatingAnchor;
  return validFrame(frame) && (frame.workArea === undefined || validFrame(frame.workArea))
    && (frame.displayId === undefined || typeof frame.displayId === "string");
}

function selectDisplay(entry: FloatingAnchor, screens: readonly FloatingDisplay[]) {
  let best: FloatingDisplay | undefined;
  let overlap = -1;
  let distance = Infinity;
  const { x, y } = entry.origin;
  const { width, height } = entry.size;
  for (const screen of screens) {
    const area = screen.visibleBounds;
    if (!validFrame(area)) continue;
    if (screen.id === entry.displayId) return screen;
    const left = area.origin.x;
    const top = area.origin.y;
    const right = left + area.size.width;
    const bottom = top + area.size.height;
    const pixels = Math.max(0, Math.min(right, x + width) - Math.max(left, x))
      * Math.max(0, Math.min(bottom, y + height) - Math.max(top, y));
    const dx = Math.max(0, left - x - width / 2, x + width / 2 - right);
    const dy = Math.max(0, top - y - height / 2, y + height / 2 - bottom);
    const gap = dx * dx + dy * dy;
    if (pixels > overlap || (pixels === overlap && (gap < distance || (gap === distance && screen.primary)))) {
      overlap = pixels;
      distance = gap;
      best = screen;
    }
  }
  return best;
}

function fit(value: number, min: number, range: number, snap: number) {
  const offset = Math.min(range, Math.max(0, value - min));
  if (Math.min(offset, range - offset) <= snap) return min + (offset <= range / 2 ? 0 : range);
  return min + offset;
}

export function placeFloatingWindow(
  anchor: FloatingAnchor, displays: readonly FloatingDisplay[], options: FloatingPlacementOptions = {},
): { entry: FloatingAnchor; bounds: Bounds } {
  if (!validFloatingAnchor(anchor)) throw new RangeError("Invalid floating window anchor");
  const panel = options.panelSize;
  if (panel && !validFrame({ origin: anchor.origin, size: panel })) throw new RangeError("Invalid floating panel size");
  const screen = selectDisplay(anchor, displays);
  // During display reconfiguration NSH may briefly have no screens. Keep the
  // saved frame intact until a valid work area is published.
  if (!screen) return { entry: anchor, bounds: { origin: anchor.origin, size: panel ?? anchor.size } };
  const area = screen.visibleBounds;
  const previous = anchor.workArea;
  const threshold = options.snap === true ? 16
    : typeof options.snap === "number" && Number.isFinite(options.snap) ? Math.max(0, options.snap) : 0;
  function axis(direction: "x" | "y", length: "width" | "height") {
    const min = area.origin[direction];
    const extent = area.size[length];
    const size = Math.min(anchor.size[length], extent);
    const oldRange = previous ? previous.size[length] - anchor.size[length] : 0;
    const absolute = anchor.origin[direction];
    const desired = previous && oldRange > 0
      ? min + (absolute - previous.origin[direction]) * (extent - size) / oldRange : absolute;
    const point = fit(desired, min, extent - size, threshold);
    const expanded = Math.min(panel?.[length] ?? size, extent);
    // Grow toward the side with most room and preserve the nearer edge.
    const position = point - min <= (extent - size) / 2 ? point : point + size - expanded;
    return { point, size, expanded, position: fit(position, min, extent - expanded, 0) };
  }
  const x = axis("x", "width");
  const y = axis("y", "height");
  return {
    entry: {
      origin: { x: x.point, y: y.point }, size: { width: x.size, height: y.size },
      displayId: screen.id, workArea: area,
    },
    bounds: { origin: { x: x.position, y: y.position }, size: { width: x.expanded, height: y.expanded } },
  };
}
