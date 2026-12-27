import { pixelRatio, platform, safeArea, windowSize as surfaceSize, type Edges, type OS, type Size } from "nsh";
import { currentWindow, displays, isAvailable, windowState, type WindowState } from "nsh/desktop";

export const supportsNativeWindow = isAvailable && platform.idiom !== "terminal" && platform.name === platform.os;

function contentSize(state: WindowState | null): Size {
  // The app surface can belong to a different window in a multi-window app.
  return state?.contentBounds.size ?? surfaceSize();
}

/** Current window's content in logical points, before safe-area insets. */
export function windowSize(): Size {
  return contentSize(supportsNativeWindow ? windowState() : null);
}

function available(size: Size, margin: number): Size {
  const insets = safeArea();
  return {
    width: Math.max(0, size.width - insets.left - insets.right - 2 * margin),
    height: Math.max(0, size.height - insets.top - insets.bottom - 2 * margin),
  };
}

/** Content width after system insets and a margin on each side. */
export function availableWidth(margin = 0): number {
  return available(windowSize(), margin).width;
}

/** Content height after system insets and a margin above and below. */
export function availableHeight(margin = 0): number {
  return available(windowSize(), margin).height;
}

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

/** Capture the containing window during render. Read its live properties in JSX or effects. */
export function useWindowInfo(): WindowInfo {
  const win = supportsNativeWindow ? currentWindow() : null;
  const state = () => win?.state() ?? null;
  const size = () => contentSize(state());
  const resizable = (value: WindowState | null) => value?.mode === "normal" && !value.minimized;
  return {
    id: win?.id ?? null,
    os: platform.os,
    get size() { return size(); },
    get availableSize() { return available(size(), 0); },
    get safeArea() { return safeArea(); },
    get orientation() {
      const { width, height } = size();
      if (width === height) return "square";
      return width > height ? "landscape" : "portrait";
    },
    get scaleFactor() { return state()?.scaleFactor ?? pixelRatio(); },
    get screenSize() { return screenInfo(state()).size; },
    get screenSource() { return screenInfo(state()).source; },
    get state() { return state(); },
    get canResize() { return resizable(state()); },
    setSize({ width, height }) {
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
