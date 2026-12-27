import { platform, UrlScheme, type UrlSchemeChangeReason } from "nsh";
import { Window } from "nsh/desktop";
import { BackHandler } from "nsh/mobile";
import { supportsNativeWindow } from "../window-info";

export type { UrlSchemeChangeReason } from "nsh";

export function onSystemBack(handle: () => boolean) {
  return BackHandler.on("press", handle);
}

export function onAppLink(handle: (url: string) => void) {
  return UrlScheme.on("open", event => handle(event.url));
}

export function focusLinkWindow(id: string) {
  if (supportsNativeWindow) Window.get(id)?.focus();
}

export const webHistory = {
  available: platform.os === "web",
  url: () => UrlScheme.url(),
  write(url: string, history: "push" | "replace") {
    UrlScheme.setUrl(url, { history });
  },
  onChange(handle: (url: string, reason: UrlSchemeChangeReason) => void) {
    return UrlScheme.on("change", event => handle(event.url, event.reason));
  },
};
