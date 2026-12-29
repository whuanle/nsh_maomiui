import { cleanup, effect, lifecycle, untracked, wakeCount } from "nsh";
import { usePageActive } from "../foundation/page-active";
import { EmbeddedViewport } from "../platform/window-info";
import { bindApplicationEvents, bindWindowEvents, type ApplicationEvents, type WindowEvents } from "../platform/lifecycle";
import { observePage, observePhases, type PageLifecycle, type PhaseHooks } from "../runtime/lifecycle";
import { useDiagnostics } from "./diagnostics";

export type { AppPhase, PageLifecycle } from "../runtime/lifecycle";
export type AppLifecycle = ApplicationEvents & PhaseHooks;

/** Register once at the application root. Listeners live as long as the owner. */
export function useAppLifecycle(hooks: AppLifecycle) {
  bindApplicationEvents(hooks);
  observePhases(hooks, lifecycle, wakeCount);
  return lifecycle;
}

export interface WindowLifecycle extends WindowEvents {
  onOpen?(): void;
  onClose?(): void;
}

/** Install in the window's content. The owner's teardown also covers forced parent closure. */
export function useWindowLifecycle(hooks: WindowLifecycle) {
  const diagnostics = useDiagnostics();
  diagnostics.record("window.open");
  cleanup(() => diagnostics.record("window.close"));
  untracked(() => hooks.onOpen?.());
  cleanup(() => hooks.onClose?.());
  const viewport = EmbeddedViewport();
  if (viewport) {
    // A card has local bounds and no independent desktop focus, display or mode.
    if (hooks.onBoundsChange) effect(() => {
      const size = viewport.size();
      untracked(() => hooks.onBoundsChange?.({ origin: { x: 0, y: 0 }, size }));
    });
    return;
  }
  if (bindWindowEvents(hooks)) return;
  let focused = untracked(lifecycle) === "active";
  effect(() => {
    const next = lifecycle() === "active";
    if (next === focused) return;
    focused = next;
    untracked(() => next ? hooks.onFocus?.() : hooks.onBlur?.());
  });
}

/** Cached pages leave and re-enter; only eviction / unmount disposes them. */
export function usePageLifecycle(hooks: PageLifecycle) {
  const active = usePageActive();
  const diagnostics = useDiagnostics();
  observePage(hooks, active, lifecycle, event => diagnostics.record(event));
}
