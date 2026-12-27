import { useProviderStyles } from "./component-styles";
import { StyledContent, type TailwindProps } from "./tailwind";
import { batch, cleanup, computed, createAnimatedValue, signal, untracked, View, type JSX, type PanEvent } from "nsh";
import { BackHandler } from "nsh/mobile";
import { CachedPages, type RouteCacheOptions } from "./route-cache";
import { usePageActive } from "./page-active";
import { ServiceBoundary } from "./service-scope";
import { createContext } from "./scope";
import { usePlatform } from "./context";
import { motionTokens, MotionView, type MotionPreset } from "./motion";
import { useTheme } from "./theme";
import { useI18n } from "./i18n";

type Values = Readonly<Record<string, string>>;
export type { RouteCacheOptions } from "./route-cache";

export interface RouterSnapshot {
  readonly entries: readonly string[];
  readonly index: number;
}

/** Group routes under one shared path while preserving the child names. */
export function nestRoutes<Name extends string>(prefix: string, children: Readonly<Record<Name, string>>) {
  if (!segments(prefix) || /[?#]/.test(prefix)) throw new Error("Invalid route prefix: " + prefix);
  const routes = Object.create(null) as Record<Name, string>;
  for (const name of Object.keys(children) as Name[]) {
    const child = children[name];
    if (!segments(child)) throw new Error("Invalid child route: " + child);
    routes[name] = prefix.replace(/\/$/, "") + child;
  }
  return routes;
}

export type RouteTarget<Name extends string = string> = string | {
  name: Name;
  params?: Values;
  query?: Values;
};

export interface RouteLocation<Name extends string = string> {
  readonly name: Name;
  readonly path: string;
  readonly fullPath: string;
  readonly params: Values;
  readonly query: Values;
}

export interface Navigation<Name extends string = string> {
  from: RouteLocation<Name>;
  to: RouteLocation<Name>;
  action: "push" | "replace" | "back" | "forward";
  /** Retry the same operation after a guard has blocked it, if history hasn't changed. */
  retry: () => boolean;
}

export interface RouterOptions<Name extends string> {
  routes: Readonly<Record<Name, string>>;
  initial: RouteTarget<NoInfer<Name>>;
  beforeEach?: (navigation: Navigation<NoInfer<Name>>) => boolean | Promise<boolean>;
  /** Report thrown or rejected guards without changing history. */
  onError?: (error: unknown) => void;
}

function segments(path: string) {
  if (path === "/") return [];
  if (!path.startsWith("/") || path.includes("//")) return null;
  return path.replace(/\/$/, "").slice(1).split("/");
}

export function parseQuery(search: string): Values {
  const values: Record<string, string> = Object.create(null);
  for (const pair of search.split("&")) {
    if (!pair) continue;
    const split = pair.indexOf("=");
    const key = split < 0 ? pair : pair.slice(0, split);
    const value = split < 0 ? "" : pair.slice(split + 1);
    values[decodeURIComponent(key.replace(/\+/g, " "))] = decodeURIComponent(value.replace(/\+/g, " "));
  }
  return values;
}

/** Each application or window owns a separate in-memory history. */
export function createRouter<Name extends string>(options: RouterOptions<Name>) {
  const patterns = new Map<Name, string[]>();
  const literals = new Map<string, Name>();
  const seen = new Set<string>();
  for (const name of Object.keys(options.routes) as Name[]) {
    const pattern = options.routes[name];
    const parts = segments(pattern);
    if (!name || !parts || /[?#]/.test(pattern)) throw new Error("Invalid route: " + pattern);
    const keys = parts.filter(part => part.startsWith(":"));
    if (keys.some(key => !/^:[A-Za-z_]\w*$/.test(key)) || new Set(keys).size !== keys.length) {
      throw new Error("Invalid route parameters: " + pattern);
    }
    const shape = parts.map(part => part.startsWith(":") ? ":" : part).join("/");
    if (seen.has(shape)) throw new Error("Duplicate route pattern: " + pattern);
    seen.add(shape);
    patterns.set(name, parts);
    if (!keys.length) literals.set("/" + parts.map(encodeURIComponent).join("/"), name);
  }

  // At the first differing segment a literal beats a parameter, in any registration order.
  const ranked = [...patterns].filter(([, parts]) => parts.some(p => p.startsWith(":")));
  ranked.sort(([, a], [, b]) => {
    if (a.length !== b.length) return a.length - b.length;
    for (let i = 0; i < a.length; i++) {
      const diff = Number(a[i].startsWith(":")) - Number(b[i].startsWith(":"));
      if (diff) return diff;
    }
    return 0;
  });

  function resolve(target: RouteTarget<Name>): RouteLocation<Name> | null {
    try {
      let parts: string[];
      let query: Values;
      if (typeof target === "string") {
        if (target.includes("#")) return null;
        const split = target.indexOf("?");
        const raw = segments(split < 0 ? target : target.slice(0, split));
        if (!raw) return null;
        parts = raw.map(decodeURIComponent);
        query = parseQuery(split < 0 ? "" : target.slice(split + 1));
      } else {
        const pattern = patterns.get(target.name);
        if (!pattern) return null;
        parts = [];
        for (const part of pattern) {
          if (!part.startsWith(":")) parts.push(part);
          else {
            const key = part.slice(1);
            if (!target.params || !Object.hasOwn(target.params, key) || !target.params[key]) return null;
            parts.push(target.params[key]);
          }
        }
        query = Object.assign(Object.create(null), target.query);
      }
      const path = "/" + parts.map(encodeURIComponent).join("/");
      const name = literals.get(path) ?? ranked.find(([, pattern]) =>
        pattern.length === parts.length && pattern.every((p, i) => p.startsWith(":") || p === parts[i]))?.[0];
      // A named target must round-trip to the same page, even next to a reserved literal.
      if (!name || (typeof target !== "string" && name !== target.name)) return null;
      const params: Record<string, string> = Object.create(null);
      patterns.get(name)!.forEach((p, i) => { if (p.startsWith(":")) params[p.slice(1)] = parts[i]; });
      const search = Object.keys(query).sort().map(key =>
        encodeURIComponent(key) + "=" + encodeURIComponent(query[key])).join("&");
      const fullPath = search ? path + "?" + search : path;
      return Object.freeze({ name, path, fullPath, params: Object.freeze(params), query: Object.freeze(query) });
    } catch (error) {
      if (error instanceof URIError) return null;
      throw error;
    }
  }

  const initial = resolve(options.initial);
  if (!initial) throw new Error("Invalid initial route");
  let entries = [initial];
  const history = signal({ location: initial, index: 0, action: null as Navigation<Name>["action"] | null });
  const current = computed(() => history().location);
  const pending = signal(false);
  let revision = 0;
  const subscribers = new Set<(action: Navigation<Name>["action"]) => void>();
  const caches = new Set<(name?: Name) => void>();

  function move(action: Navigation<Name>["action"], target?: RouteTarget<Name>, distance = 1,
    restored?: { entries: RouteLocation<Name>[]; index: number }): boolean | Promise<boolean> {
    const snapshot = history();
    const { index, location: from } = snapshot;
    const next = restored?.index ?? (action === "back" ? index - distance : action === "replace" ? index : index + distance);
    const to = restored ? restored.entries[next] : target === undefined ? entries[next] : resolve(target);
    if (!to || (target !== undefined && from.fullPath === to.fullPath)) return false;
    const request = ++revision;
    const retry = () => request === revision && snapshot === history()
      && move(action, target === undefined ? undefined : to.fullPath, distance, restored) === true;
    function finish(allowed: boolean) {
      if (revision !== request) return false;
      batch(() => {
        pending.set(false);
        if (!allowed) return;
        if (restored) entries = restored.entries;
        if (action === "push") entries.length = next;
        entries[next] = to!;
        history.set({ location: to!, index: next, action });
      });
      if (allowed) for (const notify of subscribers) notify(action);
      return allowed;
    }
    let decision: boolean | Promise<boolean>;
    try {
      decision = options.beforeEach ? options.beforeEach({ from, to, action, retry }) : true;
    } catch (error) {
      finish(false);
      if (!options.onError) throw error;
      options.onError(error);
      return false;
    }
    if (typeof decision === "boolean") return finish(decision);
    if (revision === request) pending.set(true);
    return decision.then(finish, error => {
      if (revision === request) {
        finish(false);
        options.onError?.(error);
      }
      return false;
    });
  }

  function snapshot(): RouterSnapshot {
    return { entries: entries.map(entry => entry.fullPath), index: history().index };
  }

  async function restore(saved: RouterSnapshot): Promise<boolean> {
    if (!Array.isArray(saved?.entries) || !Number.isSafeInteger(saved.index)
      || saved.index < 0 || saved.index >= saved.entries.length) return false;
    const restored: RouteLocation<Name>[] = [];
    for (const path of saved.entries) {
      const route = typeof path === "string" && resolve(path);
      if (!route) return false;
      restored.push(route);
    }
    return move("replace", undefined, 1, { entries: restored, index: saved.index });
  }

  return {
    current, resolve, snapshot, restore,
    pending: () => pending(),
    subscribe(listener: (action: Navigation<Name>["action"]) => void) {
      subscribers.add(listener);
      return () => { subscribers.delete(listener); };
    },
    clearCache(name?: Name) {
      for (const clear of caches) clear(name);
    },
    /** @internal Owned by each mounted RouterView. */
    registerCache(clear: (name?: Name) => void) {
      caches.add(clear);
      return () => { caches.delete(clear); };
    },
    lastAction: () => history().action,
    canGoBack: () => history().index > 0,
    canGoForward: () => history().index < entries.length - 1,
    /** Synchronous calls report whether the route changed immediately. */
    push: (target: RouteTarget<Name>) => move("push", target) === true,
    replace: (target: RouteTarget<Name>) => move("replace", target) === true,
    back: () => move("back") === true,
    forward: () => move("forward") === true,
    async navigate(target: RouteTarget<Name>, mode: "push" | "replace" = "push") {
      return move(mode, target);
    },
    async go(delta: number) {
      if (!Number.isSafeInteger(delta) || !delta) return false;
      return move(delta < 0 ? "back" : "forward", undefined, Math.abs(delta));
    },
  };
}

export type Router<Name extends string = string> = ReturnType<typeof createRouter<Name>>;
export type RoutePages<Name extends string> = {
  [Page in Name]: (route: RouteLocation<Page>) => JSX.Element;
};
export type RouteLayout<Name extends string = string> = (props: {
  current: () => RouteLocation<Name>; children?: JSX.Element;
}) => JSX.Element;

export const RouterContext = createContext<Router | null>(null);

export function useRouter() {
  const router = RouterContext();
  if (!router) throw new Error("useRouter requires a RouterView");
  return router;
}

export interface RouterViewProps<Name extends string> extends TailwindProps {
  router: Router<Name>;
  pages: RoutePages<NoInfer<Name>>;
  /** Stays mounted while its child pages change. RouterViews may be nested. */
  layout?: RouteLayout<NoInfer<Name>>;
  keepAlive?: boolean | RouteCacheOptions<NoInfer<Name>>;
  /** Claim Android back only when this view is active and can navigate back. */
  systemBack?: boolean;
  transition?: MotionPreset | "auto";
  /** For full-screen history views that own the leading screen edge. */
  gestureEnabled?: boolean;
}

function BackGesture(props: { enabled: boolean; children?: JSX.Element }) {
  const router = useRouter();
  const theme = useTheme();
  const i18n = useI18n();
  const rtl = () => i18n.direction() === "rtl";
  const drag = createAnimatedValue(0);
  let width = 0;
  const release = (event: PanEvent) => {
    const sign = rtl() ? -1 : 1;
    const distance = event.translation.x * sign;
    const speed = event.velocity.x * sign;
    const commit = distance >= width / 3 || (distance >= 32 && speed > 650);
    if (props.enabled && !event.cancelled && width > 0 && commit && router.back()) return;
    if (theme.motion === "reduced") drag.set(0);
    else void drag.spring(0, { ...motionTokens.spring, velocity: event.velocity.x });
  };
  return (
    <View style={{ flexGrow: 1, flexShrink: 1, transform: props.enabled && theme.motion === "normal" ? [{ translateX: drag }] : undefined }}
      onLayout={({ bounds }) => { width = bounds.size.width; }}
      pan={props.enabled ? { x: drag } : undefined}
      panActivation={props.enabled ? { edge: rtl() ? "right" : "left", activeOffsetX: 10, failOffsetY: 12 } : undefined}
      onPanEnd={props.enabled ? release : undefined}>
      {props.children}
    </View>
  );
}

export function RouterView<Name extends string>(source: RouterViewProps<Name>) {
  const props = useProviderStyles("RouterView", source);
  const platform = usePlatform();
  const active = usePageActive();
  const caching = computed(() => !!props.keepAlive);
  if ("systemBack" in props && platform.os === "android") {
    cleanup(BackHandler.on("press", () => {
      if (!props.systemBack || !active() || !props.router.canGoBack()) return false;
      props.router.back();
      // A veto (including a pending guard) must not exit the application.
      return true;
    }));
  }
  let previousPath: string | undefined;
  const page = (route: RouteLocation<Name>) => {
    const render = props.pages[route.name];
    const transition = untracked(() => props.transition ?? "none");
    const gesture = "gestureEnabled" in props && (caching() || props.router.canGoBack());
    const appear = previousPath !== undefined && previousPath !== route.path;
    previousPath = route.path;
    const content = () => (
      <ServiceBoundary scope="page">
        {gesture
          ? <BackGesture enabled={!!props.gestureEnabled && props.router.canGoBack()}>{render(route)}</BackGesture>
          : render(route)}
      </ServiceBoundary>
    );
    if (transition === "none") return <StyledContent source={props}>{content()}</StyledContent>;
    const action = untracked(() => props.router.lastAction());
    const mobile = platform.os === "android" || platform.os === "ios";
    const preset = transition === "auto" ? (mobile && action !== "replace" ? "slide" : "fade") : transition;
    return (
      <MotionView class={props.class} classList={props.classList} appear={appear} preset={preset} reverse={action === "back"}>
        {content()}
      </MotionView>
    );
  };
  const outlet = () => caching()
    ? <CachedPages router={props.router} options={props.keepAlive!} render={page} />
    : <>{page(props.router.current())}</>;
  const Layout = props.layout;
  return (
    <RouterContext.Provider value={props.router as Router}>
      {Layout ? <Layout current={props.router.current}>{outlet()}</Layout> : outlet()}
    </RouterContext.Provider>
  );
}
