import { appInfo, keymap, signal, untracked } from "nsh";

/** The host's build flag. A packaged inspector is still a release build. */
export function isDebugMode(): boolean {
  return appInfo().development;
}

export interface DevToolsOptions {
  readonly enabled: boolean;
  /** Follow the application's active language unless the developer overrides it. */
  readonly locale?: "auto" | "zh-CN" | "en-US";
  /** null keeps the menu action but releases the key. */
  readonly shortcut: string | null;
  readonly pickShortcut: string | null;
}

const settings = signal<DevToolsOptions>(Object.freeze({
  enabled: isDebugMode(), locale: "auto", shortcut: "f12", pickShortcut: "mod+shift+c",
}));

/** Reactive configuration. Does not load an inspector into an uninstrumented app. */
export function devToolsOptions(): DevToolsOptions {
  return settings();
}

export function configureDevTools(options: Partial<DevToolsOptions>): void {
  const previous = untracked(settings);
  const normalize = (value: string | null) => value === null ? null : value.trim().toLowerCase();
  const shortcut = normalize(options.shortcut === undefined ? previous.shortcut : options.shortcut);
  const pickShortcut = normalize(options.pickShortcut === undefined ? previous.pickShortcut : options.pickShortcut);
  // Validate both before publishing so a bad edit preserves the live bindings.
  const labels = [shortcut, pickShortcut].map(key => key === null ? null : keymap.label(key));
  if (labels[0] !== null && labels[0] === labels[1]) throw new Error("Duplicate DevTools shortcut");
  // Formatting alone accepts shortcuts reserved by the OS. Probe synchronously
  // and immediately release the binding before any configuration is changed.
  for (const key of [shortcut, pickShortcut]) {
    if (key !== null) keymap.bind(key, () => {})();
  }
  settings.set(Object.freeze({ enabled: options.enabled ?? previous.enabled, locale: options.locale ?? previous.locale,
    shortcut, pickShortcut }));
}
