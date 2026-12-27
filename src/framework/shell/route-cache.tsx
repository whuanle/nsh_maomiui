import { cleanup, computed, effect, signal, untracked, View, type JSX } from "nsh";
import { PageActiveContext, usePageActive } from "../foundation/page-active";
import type { RouteLocation, Router } from "../runtime/router";

export interface RouteCacheOptions<Name extends string = string> {
  /** Cache all pages when omitted. A distinct query or parameter gets its own instance. */
  include?: readonly Name[];
  /** Maximum number of inactive instances kept in this view. Defaults to 8. */
  max?: number;
  /** Milliseconds since the page left the foreground. Omit to disable expiration. */
  ttl?: number;
}

interface Entry<Name extends string> {
  route: RouteLocation<Name>;
  lastLeft: number | null;
}

export function CachedPages<Name extends string>(props: {
  router: Router<Name>;
  options: boolean | RouteCacheOptions<Name>;
  render: (route: RouteLocation<Name>) => JSX.Element;
}) {
  const parentActive = usePageActive();
  const items = signal<Entry<Name>[]>([]);
  const retained = new Map<string, Entry<Name>>();
  let active: Entry<Name> | undefined;
  let timer: number | undefined;

  function update() {
    const current = props.router.current();
    const options = typeof props.options === "object" ? props.options : {};
    const max = Number.isFinite(options.max) ? Math.max(0, Math.floor(options.max!)) : 8;
    const ttl = Number.isFinite(options.ttl) ? Math.max(0, options.ttl!) : Infinity;
    const now = Date.now();
    if (active && active.route.fullPath !== current.fullPath) {
      active.lastLeft = now;
      retained.set(active.route.fullPath, active);
      active = undefined;
    }
    if (timer !== undefined) clearTimeout(timer);
    for (const [key, item] of retained) {
      if ((options.include && !options.include.includes(item.route.name)) || now - item.lastLeft! >= ttl) {
        retained.delete(key);
      }
    }
    // Remove before trimming so a back to the least recent page reuses its owner.
    active ??= retained.get(current.fullPath) ?? { route: current, lastLeft: null };
    retained.delete(current.fullPath);
    while (retained.size > max) retained.delete(retained.keys().next().value!);
    const oldest = retained.values().next().value;
    if (oldest && Number.isFinite(ttl)) {
      const delay = ttl - (now - oldest.lastLeft!);
      timer = setTimeout(update, Math.min(delay, 2147483647));
    }
    items.set([...retained.values(), active]);
  }

  effect(update);
  cleanup(props.router.registerCache(name => {
    for (const [key, item] of retained) {
      if (name === undefined || item.route.name === name) retained.delete(key);
    }
    update();
  }));
  cleanup(() => { if (timer !== undefined) clearTimeout(timer); });

  function Page(source: { entry: Entry<Name> }) {
    const entry = untracked(() => source.entry);
    const visible = computed(() => props.router.current().fullPath === entry.route.fullPath);
    const focused = () => parentActive() && visible();
    return (
      <PageActiveContext.Provider value={focused}>
        <View style={{ display: visible() ? "flex" : "none", flexShrink: 1, flexGrow: 1, minHeight: 0 }}
          accessibilityElementsHidden={!visible()}>
          {props.render(entry.route)}
        </View>
      </PageActiveContext.Provider>
    );
  }

  return <Each of={items()}>{item => <Page entry={item()} />}</Each>;
}
