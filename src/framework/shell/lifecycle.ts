import { cleanup, effect, lifecycle, untracked, UrlScheme, wakeCount } from "nsh";
import {
  Application, currentWindow,
  type ApplicationSecondInstance, type Display, type WindowState,
} from "nsh/desktop";
import { usePageActive } from "../foundation/page-active";
import { useDiagnostics } from "./diagnostics";
import { supportsNativeWindow } from "../platform/window-info";

export type AppPhase = ReturnType<typeof lifecycle>;

export interface AppLifecycle {
  quitMode?: Parameters<typeof Application.setQuitMode>[0];
  interceptSystemQuit?: boolean;
  onStart?(): void;
  onReady?(): void;
  onActivated?(): void;
  onDeactivated?(): void;
  onBackground?(): void;
  onResume?(): void;
  onWake?(count: number): void;
  onReopen?(): void;
  onSecondInstance?(launch: ApplicationSecondInstance): void;
  onOpenFiles?(paths: readonly string[]): void;
  onOpenUrl?(url: string): void;
  onLastWindowClosed?(): void;
  onBeforeExit?(): boolean | Promise<boolean>;
  onExit?(): void | Promise<void>;
}

// The OS waits for a single decision. Web's beforeunload can only be approved synchronously.
function listenForQuit(guard: NonNullable<AppLifecycle["onBeforeExit"]>, system: boolean) {
  let pending = false;
  let disposed = false;
  const decide = (approved: boolean) => {
    if (disposed) return;
    pending = false;
    if (approved) Application.quit();
    else Application.cancelQuitRequest();
  };
  const off = Application.on("quitRequest", () => {
    if (pending) return;
    pending = true;
    try {
      const result = guard();
      if (typeof result === "boolean") decide(result);
      else void result.then(decide, () => decide(false));
    } catch {
      decide(false);
    }
  });
  if (system) Application.setQuitRequestOptions({ system: true });
  cleanup(() => {
    disposed = true;
    off();
    if (system) Application.setQuitRequestOptions({});
  });
}

/** Register once at the application root. Listeners live as long as the owner. */
export function useAppLifecycle(hooks: AppLifecycle) {
  if (hooks.quitMode) {
    Application.setQuitMode(hooks.quitMode);
    cleanup(() => Application.setQuitMode("platform"));
  }
  if (hooks.onBeforeExit) listenForQuit(hooks.onBeforeExit, !!hooks.interceptSystemQuit);
  if (hooks.onExit) cleanup(Application.on("quit", hooks.onExit));
  if (hooks.onLastWindowClosed) cleanup(Application.on("lastWindowClosed", hooks.onLastWindowClosed));
  if (hooks.onReopen) cleanup(Application.on("reopen", hooks.onReopen));
  if (hooks.onSecondInstance) cleanup(Application.on("secondInstance", hooks.onSecondInstance));
  if (hooks.onOpenFiles) cleanup(Application.on("openFiles", event => hooks.onOpenFiles?.(event.paths)));
  if (hooks.onOpenUrl) cleanup(UrlScheme.on("open", event => hooks.onOpenUrl?.(event.url)));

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
  return lifecycle;
}

export interface WindowLifecycle {
  onOpen?(): void;
  onFocus?(): void;
  onBlur?(): void;
  onModeChange?(mode: WindowState["mode"], minimized: boolean): void;
  onBoundsChange?(bounds: WindowState["bounds"]): void;
  onDisplayChange?(display: Display): void;
  onClose?(): void;
}

/** Install in the window's content. The owner's teardown also covers forced parent closure. */
export function useWindowLifecycle(hooks: WindowLifecycle) {
  const diagnostics = useDiagnostics();
  diagnostics.record("window.open");
  cleanup(() => diagnostics.record("window.close"));
  untracked(() => hooks.onOpen?.());
  cleanup(() => hooks.onClose?.());
  if (supportsNativeWindow) {
    const window = currentWindow();
    window.on("focusChange", event => event.focused ? hooks.onFocus?.() : hooks.onBlur?.());
    if (hooks.onModeChange) window.on("modeChange", e => hooks.onModeChange?.(e.mode, e.minimized));
    if (hooks.onBoundsChange) window.on("boundsChange", e => hooks.onBoundsChange?.(e.bounds));
    if (hooks.onDisplayChange) window.on("displayChange", e => hooks.onDisplayChange?.(e.display));
    return;
  }
  let focused = untracked(lifecycle) === "active";
  effect(() => {
    const next = lifecycle() === "active";
    if (next === focused) return;
    focused = next;
    untracked(() => next ? hooks.onFocus?.() : hooks.onBlur?.());
  });
}

export interface PageLifecycle {
  onEnter?(): void;
  onLeave?(): void;
  onPause?(): void;
  onResume?(): void;
  onDispose?(): void;
}

/** Cached pages leave and re-enter; only eviction / unmount disposes them. */
export function usePageLifecycle(hooks: PageLifecycle) {
  const active = usePageActive();
  const diagnostics = useDiagnostics();
  let visible = false;
  let paused = false;
  effect(() => {
    const next = active();
    const background = lifecycle() === "background";
    untracked(() => {
      if (next !== visible) {
        visible = next;
        diagnostics.record(next ? "page.enter" : "page.leave");
        if (next) hooks.onEnter?.();
        else hooks.onLeave?.();
      }
      const suspend = !visible || background;
      if (suspend === paused) return;
      paused = suspend;
      diagnostics.record(paused ? "page.pause" : "page.resume");
      if (paused) hooks.onPause?.();
      else hooks.onResume?.();
    });
  });
  cleanup(() => {
    if (visible) {
      diagnostics.record("page.leave");
      hooks.onLeave?.();
    }
    diagnostics.record("page.dispose");
    hooks.onDispose?.();
  });
}
