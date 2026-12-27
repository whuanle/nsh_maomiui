import { cleanup, UrlScheme } from "nsh";
import { Application, currentWindow, type ApplicationSecondInstance, type Display, type WindowState } from "nsh/desktop";
import { supportsNativeWindow } from "./window-info";

export interface ApplicationEvents {
  quitMode?: Parameters<typeof Application.setQuitMode>[0];
  interceptSystemQuit?: boolean;
  onReopen?(): void;
  onSecondInstance?(launch: ApplicationSecondInstance): void;
  onOpenFiles?(paths: readonly string[]): void;
  onOpenUrl?(url: string): void;
  onLastWindowClosed?(): void;
  onBeforeExit?(): boolean | Promise<boolean>;
  onExit?(): void | Promise<void>;
}

// The OS waits for a single decision. Web's beforeunload can only be approved synchronously.
function listenForQuit(guard: NonNullable<ApplicationEvents["onBeforeExit"]>, system: boolean) {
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

export function bindApplicationEvents(hooks: ApplicationEvents) {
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
}

export interface WindowEvents {
  onFocus?(): void;
  onBlur?(): void;
  onModeChange?(mode: WindowState["mode"], minimized: boolean): void;
  onBoundsChange?(bounds: WindowState["bounds"]): void;
  onDisplayChange?(display: Display): void;
}

export function bindWindowEvents(hooks: WindowEvents) {
  if (!supportsNativeWindow) return false;
  const window = currentWindow();
  cleanup(window.on("focusChange", event => event.focused ? hooks.onFocus?.() : hooks.onBlur?.()));
  if (hooks.onModeChange) cleanup(window.on("modeChange", e => hooks.onModeChange?.(e.mode, e.minimized)));
  if (hooks.onBoundsChange) cleanup(window.on("boundsChange", e => hooks.onBoundsChange?.(e.bounds)));
  if (hooks.onDisplayChange) cleanup(window.on("displayChange", e => hooks.onDisplayChange?.(e.display)));
  return true;
}
