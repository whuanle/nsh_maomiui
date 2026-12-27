import { cleanup, platform, signal, untracked, UrlScheme, type UrlSchemeChangeReason } from "nsh";
import { usePersistentState, type PersistenceOptions } from "./persistence";
import { createAppLink, parseAppLink, useAppLinks } from "./app-links";
import type { Router, RouterSnapshot, RouteTarget } from "./router";

export interface RouterHostOptions<Name extends string = string> {
  /** Web only. Hash mode also works on static file servers. */
  web?: "hash" | "path";
  /** Path mode deployment prefix, for example /console. */
  basePath?: string;
  /** Custom schemes registered in nsh.json, without the trailing colon. */
  schemes?: readonly string[];
  /** Restrict external navigation to these named pages. */
  linkRoutes?: readonly Name[];
  /** Show the target desktop window for an accepted link, even on a repeated activation. */
  focusWindow?: string;
  onError?: (error: unknown) => void;
}

/** An allow-listed link maps to one local route. Never open arbitrary URLs. */
export function linkPath(url: string, schemes: readonly string[]) {
  return parseAppLink(url, schemes)?.fullPath ?? null;
}

/** Bind once in the root that owns the application's public address. */
export function useRouterHost<Name extends string>(router: Router<Name>, options: RouterHostOptions<NoInfer<Name>>) {
  const web = platform.os === "web" && options.web;
  const prefix = (options.basePath ?? "").replace(/\/$/, "");
  if (prefix && (!prefix.startsWith("/") || /[?#\\]|\/\//.test(prefix))) {
    throw new Error("Invalid router base path");
  }
  let disposed = false;
  cleanup(() => { disposed = true; });

  function webPath(address: string) {
    if (web === "hash") {
      const hash = address.indexOf("#");
      return hash < 0 ? null : address.slice(hash + 1);
    }
    const url = URL.parse(address);
    if (!url || !(url.pathname === prefix || url.pathname.startsWith(prefix + "/"))) return null;
    return (url.pathname.slice(prefix.length) || "/") + url.search;
  }

  function write(mode: "push" | "replace") {
    const address = UrlScheme.url();
    if (!web || !address || disposed) return;
    const path = router.current().fullPath;
    if (webPath(address) === path) return;
    const url = web === "hash" ? address.split("#")[0] + "#" + path : new URL(address).origin + prefix + path;
    UrlScheme.setUrl(url, { history: mode });
  }

  const schemes = options.schemes ?? [];
  function resolveLink(target: RouteTarget<Name>) {
    const route = router.resolve(target);
    return route && (!options.linkRoutes || options.linkRoutes.includes(route.name)) ? route : null;
  }

  function href(target: RouteTarget<Name>, scheme = schemes[0]) {
    const route = resolveLink(target);
    if (!route || !scheme || !schemes.some(item => item.toLowerCase() === scheme.toLowerCase())) return null;
    return createAppLink(scheme, route.fullPath);
  }

  function report(error: unknown) {
    if (!disposed) options.onError?.(error);
  }

  const { open } = useAppLinks({
    schemes, focusWindow: options.focusWindow, onError: report,
    accept: link => !!resolveLink(link.fullPath),
    onOpen: link => router.navigate(link.fullPath),
  });
  if (web) {
    let generation = 0;
    async function change(url: string, reason: UrlSchemeChangeReason) {
      const request = ++generation;
      const target = webPath(url);
      const route = target && router.resolve(target);
      if (route && route.fullPath !== router.current().fullPath) {
        const { entries, index } = router.snapshot();
        const position = reason === "back" && index > 0 ? entries.lastIndexOf(route.fullPath, index - 1)
          : reason === "forward" ? entries.indexOf(route.fullPath, index + 1) : -1;
        if (position >= 0) await router.go(position - index);
        else await router.navigate(route.fullPath, "replace");
      }
      // A rejected guard, invalid address or canonical query must leave the
      // URL and the view in agreement without appending another history entry.
      if (request === generation) write("replace");
    }
    cleanup(router.subscribe(action => write(action === "push" ? "push" : "replace")));
    cleanup(UrlScheme.on("change", event => { void change(event.url, event.reason).catch(report); }));
    void change(UrlScheme.url() ?? "", "address").catch(report);
  }
  return { open, href };
}

/** A separate key per workspace keeps window history independent. */
export function useRouterPersistence<Name extends string>(
  router: Router<Name>, key: string, options?: Pick<PersistenceOptions<RouterSnapshot>, "debounce" | "storage" | "version" | "migrate">,
) {
  const state = usePersistentState<RouterSnapshot | null>(key, null, { ...options, sync: false });
  const ready = signal(false);
  const error = signal<unknown>(null);
  let disposed = false;
  // The host may have already committed a startup deep link before this hook ran.
  let changed = untracked(router.lastAction) !== null;
  cleanup(() => { disposed = true; });
  cleanup(router.subscribe(() => {
    changed = true;
    state.set(router.snapshot());
  }));
  const loaded = state.loaded.then(async () => {
    const saved = state.value();
    if (!saved || changed || disposed || router.pending()) return false;
    return router.restore(saved);
  }).catch(cause => {
    error.set(cause);
    return false;
  }).finally(() => ready.set(true));
  return { loaded, ready: () => ready(), error: () => error() ?? state.error(), flush: state.flush, reset: state.reset };
}
