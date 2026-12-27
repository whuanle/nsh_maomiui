import { cleanup, effect, platform } from "nsh";
import { isAvailable, Tray, type TrayOptions } from "nsh/desktop";

export type PlatformFeature = "Window" | "TitleBar" | "MenuBar" | "Tray"
  | "Canvas" | "Scrollbar" | "NavStack";
export type PlatformProbe = () => boolean | Promise<boolean>;

/** Preflight only. Custom probes check their own platform requirements.
 * Await the result when the probe may be asynchronous. */
export function canMount(feature: PlatformFeature | (() => boolean)): boolean;
export function canMount(feature: PlatformFeature | PlatformProbe): boolean | Promise<boolean>;
export function canMount(feature: PlatformFeature | PlatformProbe): boolean | Promise<boolean> {
  if (typeof feature === "function") {
    try {
      const result = feature();
      return typeof result === "boolean" ? result : result.catch(() => false);
    } catch {
      return false;
    }
  }
  if (platform.idiom === "terminal" || platform.name !== platform.os) return false;
  switch (feature) {
    case "Window":
    case "TitleBar":
    case "Tray":
      return isAvailable;
    case "MenuBar":
      return isAvailable && (platform.os === "windows" || platform.os === "linux");
    case "Canvas":
    case "Scrollbar":
    case "NavStack":
      return true;
    default:
      return false;
  }
}

/** Call once in the app owner. NSH has one tray icon per application. */
export function useTray(options: () => TrayOptions | null): boolean {
  if (canMount("Tray") !== true) return false;
  effect(() => Tray.set(options()));
  cleanup(() => Tray.set(null));
  return true;
}
