import { context, pixelRatio, platform, safeArea, type Edges, type OS, type Size } from "nsh";
import { currentWindow, displays, windowState, type WindowState } from "nsh/desktop";
import { available, contentSize, supportsNativeWindow } from "./viewport";
export { availableHeight, availableWidth, supportsNativeWindow, windowSize } from "./viewport";

function screenInfo(state: WindowState | null): { size: Size; source: WindowInfo["screenSource"] } {
  if (supportsNativeWindow) {
    const screens = displays();
    const display = state?.display ?? (screens.length === 1 ? screens[0] : null);
    if (display) return { size: display.bounds.size, source: "display" };
  }
  const viewport = contentSize(state);
  if (platform.os === "web") {
    // Track viewport changes above so rotation also refreshes browser screen dimensions.
    const screen = (globalThis as { screen?: Size }).screen;
    if (screen && screen.width > 0 && screen.height > 0) {
      return { size: { width: screen.width, height: screen.height }, source: "browser" };
    }
  }
  return { size: viewport, source: "viewport" };
}

/** Whole display in points where available, otherwise the app viewport. */
export function screenSize(): Size {
  return screenInfo(supportsNativeWindow ? windowState() : null).size;
}

export interface WindowInfo {
  readonly id: string | null;
  readonly os: OS;
  readonly size: Size;
  readonly availableSize: Size;
  readonly safeArea: Edges;
  readonly orientation: "portrait" | "landscape" | "square";
  readonly scaleFactor: number;
  readonly screenSize: Size;
  readonly screenSource: "display" | "browser" | "viewport";
  readonly state: WindowState | null;
  readonly canResize: boolean;
  /** Request a content size in points. True means sent, read size for the actual result. */
  setSize(size: Partial<Size>): boolean;
}

export const EmbeddedViewport = context<{ id: string; size(): Size } | null>(null);

/** Capture the containing window during render. Read its live properties in JSX or effects. */
export function useWindowInfo(): WindowInfo {
  const viewport = EmbeddedViewport();
  const win = supportsNativeWindow ? currentWindow() : null;
  const state = () => win?.state() ?? null;
  const size = () => viewport?.size() ?? contentSize(state());
  const resizable = (value: WindowState | null) => value?.mode === "normal" && !value.minimized;
  return {
    id: viewport?.id ?? win?.id ?? null,
    os: platform.os,
    get size() { return size(); },
    get availableSize() { return viewport ? size() : available(size(), 0); },
    get safeArea() { return viewport ? { top: 0, left: 0, bottom: 0, right: 0 } : safeArea(); },
    get orientation() {
      const { width, height } = size();
      if (width === height) return "square";
      return width > height ? "landscape" : "portrait";
    },
    get scaleFactor() { return state()?.scaleFactor ?? pixelRatio(); },
    get screenSize() { return screenInfo(state()).size; },
    get screenSource() { return screenInfo(state()).source; },
    get state() { return viewport ? null : state(); },
    get canResize() { return !viewport && resizable(state()); },
    setSize({ width, height }) {
      if (viewport) return false;
      const current = state();
      if (!win || !current || !resizable(current)) return false;
      if (width === undefined && height === undefined) return false;
      const frame = current.bounds.size;
      const content = current.contentBounds.size;
      const target: Partial<Size> = {};
      // setBounds expects the outer frame, including the system title bar.
      if (width !== undefined) {
        if (!Number.isFinite(width) || width <= 0) return false;
        target.width = width + frame.width - content.width;
      }
      if (height !== undefined) {
        if (!Number.isFinite(height) || height <= 0) return false;
        target.height = height + frame.height - content.height;
      }
      win.setBounds({ size: target });
      return true;
    },
  };
}
