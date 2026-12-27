import { cleanup, UrlScheme } from "nsh";
import { Window } from "nsh/desktop";
import { supportsNativeWindow } from "./window-info";
import { parseQuery } from "./router";
import reserved from "./reserved-schemes.json";

export interface AppLink {
  readonly url: string;
  readonly scheme: string;
  /** Local path, with the first component of scheme://orders/42 treated as a path segment. */
  readonly path: string;
  readonly fullPath: string;
  readonly query: Readonly<Record<string, string>>;
}

export interface AppLinkOptions {
  /** Use the schemes declared in the application's nsh.json, or a subset of them. */
  schemes: readonly string[];
  focusWindow?: string;
  accept?: (link: AppLink) => boolean;
  onOpen?(link: AppLink): boolean | void | Promise<boolean | void>;
  onError?: (error: unknown) => void;
}

function validScheme(value: string) {
  return /^[a-z][a-z0-9+.-]*$/i.test(value) && !reserved.includes(value.toLowerCase());
}

/** Interpret only an explicitly claimed custom protocol, never a browser origin or file path. */
export function parseAppLink(url: string, schemes: readonly string[]): AppLink | null {
  const match = /^([a-z][a-z0-9+.-]*):\/\/([^?#\\\s]*)(\?[^#\\\s]*)?$/i.exec(url);
  if (!match || /["<>\x00-\x1f\x7f]/.test(url)) return null;
  const scheme = match[1].toLowerCase();
  if (!validScheme(scheme) || !schemes.some(item => item.toLowerCase() === scheme)) return null;
  const raw = match[2];
  if (/[@:]/.test(raw) || raw.includes("//")) return null;
  // Windows Shell can turn store://orders into store://orders/ before launch.
  const path = (raw.startsWith("/") ? raw : "/" + raw).replace(/\/$/, "") || "/";
  const search = match[3] ?? "";
  try {
    for (const segment of path.split("/")) {
      const decoded = decodeURIComponent(segment);
      if (decoded === "." || decoded === ".." || /[\/\\\x00-\x1f\x7f]/.test(decoded)) return null;
    }
    if (/[\x00-\x1f\x7f]/.test(decodeURIComponent(search))) return null;
    const query = Object.freeze(parseQuery(search.slice(1)));
    return { url, scheme, path, fullPath: path + search, query };
  } catch (error) {
    if (error instanceof URIError) return null;
    throw error;
  }
}

/** Build from an encoded local route. Invalid or ambiguous paths return null. */
export function createAppLink(scheme: string, fullPath: string) {
  if (!validScheme(scheme) || !fullPath.startsWith("/") || fullPath.startsWith("//")) return null;
  const root = fullPath === "/" || fullPath.startsWith("/?");
  const url = scheme.toLowerCase() + "://" + (root ? fullPath : fullPath.slice(1));
  return parseAppLink(url, [scheme]) ? url : null;
}

/** NSH queues cold-start URLs until the first listener, then forwards subsequent activations here. */
export function useAppLinks(options: AppLinkOptions) {
  const schemes = options.schemes.map(item => item.toLowerCase());
  if (!schemes.every(validScheme)) throw new Error("Expected custom URL schemes without ://");
  let disposed = false;
  async function open(url: string) {
    if (disposed) return false;
    const link = parseAppLink(url, schemes);
    if (!link || (options.accept && !options.accept(link))) return false;
    // Bring up the existing window even when navigation stays on the current page
    // or a dirty form needs the user to answer a guard first.
    if (options.focusWindow && supportsNativeWindow) Window.get(options.focusWindow)?.focus();
    return (await options.onOpen?.(link)) !== false;
  }
  const stop = schemes.length ? UrlScheme.on("open", event => {
    void open(event.url).catch(error => {
      if (!disposed) options.onError?.(error);
    });
  }) : undefined;
  cleanup(() => {
    disposed = true;
    stop?.();
  });
  return { open };
}
