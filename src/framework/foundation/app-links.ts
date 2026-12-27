import { parseQuery } from "./query";
import reserved from "../reserved-schemes.json";

export interface AppLink {
  readonly url: string;
  readonly scheme: string;
  /** Local path, with the first component of scheme://orders/42 treated as a path segment. */
  readonly path: string;
  readonly fullPath: string;
  readonly query: Readonly<Record<string, string>>;
}

export function validScheme(value: string) {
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

/** An allow-listed link maps to one local route. Never open arbitrary URLs. */
export function linkPath(url: string, schemes: readonly string[]) {
  return parseAppLink(url, schemes)?.fullPath ?? null;
}
