import { cleanup, effect, untracked, type lifecycle } from "nsh";

export type AppPhase = ReturnType<typeof lifecycle>;

export interface PhaseHooks {
  onStart?(): void;
  onReady?(): void;
  onActivated?(): void;
  onDeactivated?(): void;
  onBackground?(): void;
  onResume?(): void;
  onWake?(count: number): void;
}

export function observePhases(hooks: PhaseHooks, lifecycle: () => AppPhase, wakeCount: () => number) {
  let previous = untracked(lifecycle);
  let backgrounded = previous === "background";
  let wakes = untracked(wakeCount);
  untracked(() => hooks.onStart?.());
  effect(() => { untracked(() => hooks.onReady?.()); });
  effect(() => {
    const phase = lifecycle();
    const count = wakeCount();
    untracked(() => {
      if (count !== wakes) hooks.onWake?.(count);
      wakes = count;
      if (phase === previous) return;
      if (previous === "active") hooks.onDeactivated?.();
      previous = phase;
      if (phase === "background") {
        backgrounded = true;
        hooks.onBackground?.();
      } else if (phase === "active") {
        if (backgrounded) hooks.onResume?.();
        backgrounded = false;
        hooks.onActivated?.();
      }
    });
  });
}

export interface PageLifecycle {
  onEnter?(): void;
  onLeave?(): void;
  onPause?(): void;
  onResume?(): void;
  onDispose?(): void;
}

export function observePage(
  hooks: PageLifecycle, active: () => boolean, lifecycle: () => AppPhase, record: (event: string) => void,
) {
  let visible = false;
  let paused = false;
  effect(() => {
    const next = active();
    const background = lifecycle() === "background";
    untracked(() => {
      if (next !== visible) {
        visible = next;
        record(next ? "page.enter" : "page.leave");
        if (next) hooks.onEnter?.();
        else hooks.onLeave?.();
      }
      const suspend = !visible || background;
      if (suspend === paused) return;
      paused = suspend;
      record(paused ? "page.pause" : "page.resume");
      if (paused) hooks.onPause?.();
      else hooks.onResume?.();
    });
  });
  cleanup(() => {
    if (visible) {
      record("page.leave");
      hooks.onLeave?.();
    }
    record("page.dispose");
    hooks.onDispose?.();
  });
}
