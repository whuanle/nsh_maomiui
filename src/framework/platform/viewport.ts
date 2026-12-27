import { platform, safeArea, windowSize as surfaceSize, type Size } from "nsh";
import { isAvailable, windowState, type WindowState } from "nsh/desktop";

export const supportsNativeWindow = isAvailable && platform.idiom !== "terminal" && platform.name === platform.os;

export function contentSize(state: WindowState | null): Size {
  // The app surface can belong to a different window in a multi-window app.
  return state?.contentBounds.size ?? surfaceSize();
}

/** Current window's content in logical points, before safe-area insets. */
export function windowSize(): Size {
  return contentSize(supportsNativeWindow ? windowState() : null);
}

export function available(size: Size, margin: number): Size {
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
