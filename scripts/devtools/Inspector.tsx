// Compiled only into the dedicated inspector target by prepare.mjs.
import { cleanup, Clipboard, computed, effect, keymap, Scroll, signal, Text, View,
  type JSX, type Point, type ScrollRef, type ViewRef } from "nsh";
import { Window } from "nsh/desktop";
import { Input, Button, Tooltip } from "nsh/base";
import { InspectorIcon, type Glyph } from "./InspectorIcon";
import { SourcePane } from "./SourcePane";
import { shellOrigin, windowOrigin } from "./source-index";
import { inspectorText, useInspectorText, type InspectorKey } from "./inspector-i18n";
import { useTheme } from "./framework/ui/design/theme";
import { canMount } from "./framework/platform/features";
import { configureDevTools, devToolsOptions, isDebugMode } from "./framework/shell/devtools";
import { parseGridCellID } from "./framework/ui/grid-semantics";
import { probes, MaomiTrace } from "./probes";
import { ancestors, buildTree, project, type Sample, type Node } from "./tree";

const font = { fontSize: 13, lineHeight: 20 } as const;
const small = { fontSize: 12, lineHeight: 18 } as const;
const styleKeys = ["backgroundColor", "color", "fontSize", "borderRadius", "paddingHorizontal", "paddingVertical", "gap", "opacity"];
function summarize(style: unknown) {
  if (!style || typeof style !== "object") return [];
  const values = style as Record<string, unknown>;
  return styleKeys.flatMap(key => {
    const value = values[key];
    return typeof value === "number" || typeof value === "string" ? [{ key, value: String(value) }] : [];
  });
}

const visible = signal(true);
const open = computed(() => devToolsOptions().enabled && visible());
const shortcut = (key: string | null) => key ? keymap.label(key) : "";
export const inspectorCommands = {
  items(appLocale: string) {
    const tr = inspectorText(() => appLocale);
    return [
      { id: "dev-enabled", testID: "dev-enabled", label: tr("enable"), checked: devToolsOptions().enabled },
      { id: "dev-show", testID: "dev-show", label: tr("inspector") + "  " + shortcut(devToolsOptions().shortcut),
        disabled: !devToolsOptions().enabled, checked: open() },
    ];
  },
  select(id: string) {
    if (id === "dev-enabled") {
      configureDevTools({ enabled: !devToolsOptions().enabled });
      visible.set(devToolsOptions().enabled);
    }
    if (id === "dev-show" && devToolsOptions().enabled) visible.set(!visible());
  },
};

export function InspectorDock(props: { children?: JSX.Element; route: string }) {
  const t = useTheme().tokens;
  const tr = useInspectorText();
  const roleName = (node: Node) => node.measured ? node.role : tr(node.role === "row" ? "row" : "component");
  const stateName = (state?: string) => state === "disabled" || state === "selected" ? tr(state) : "";
  const detached = signal(false);
  const picking = signal(false);
  const filter = signal("");
  const compact = signal(true);
  const width = signal(1280);
  const selected = signal("");
  const revision = signal(0);
  const splitSource = signal(true);
  const hover = signal("");
  const preview = signal("");
  const copied = signal(false);
  const detailsOpen = signal(true);
  const styleWidth = signal(0);
  const settings = signal(false);
  const hotkey = signal(""), pickKey = signal(""), error = signal(false);
  const rows = signal<Sample[]>([]);
  const expanded = signal(new Set<string>());
  const nodes = computed(() => buildTree(rows()));
  const target = computed(() => nodes().get(hover() || selected()));
  const caller = computed(() => {
    const tree = nodes(), node = tree.get(selected());
    if (!node || !node.path.startsWith("src/framework/")) return;
    for (const key of ancestors(tree, node.key).reverse()) {
      const parent = tree.get(key)!;
      if (parent.path.startsWith("src/workbench/") && !parent.measured) return parent;
    }
  });
  const projection = computed(() => project(nodes(), filter(), expanded(), compact(), selected(), roleName));
  const matches = computed(() => projection().lines);
  let surface: ViewRef | undefined, list: ScrollRef | undefined;
  let reading = false, disposed = false, last = "", epoch = 0, listHeight = 0;
  let copyTimer: ReturnType<typeof setTimeout> | undefined;
  let scrollTimer: ReturnType<typeof setTimeout> | undefined;

  function scrollToSelection() {
    if (scrollTimer) clearTimeout(scrollTimer);
    scrollTimer = setTimeout(() => {
      if (disposed || !open()) return;
      const index = matches().findIndex(line => line.node.key === selected());
      const capacity = Math.max(1, Math.floor(listHeight / 27));
      list?.scrollTo({ y: index < capacity ? 0 : Math.max(0, index - Math.floor(capacity / 2)) * 27, animated: false });
    }, 45);
  }
  function reveal(key: string) {
    expanded.set(new Set([...expanded(), ...ancestors(nodes(), key)]));
    scrollToSelection();
  }
  function choose(key: string, locate = false) {
    hover.set("");
    picking.set(false);
    if (!key) return;
    selected.set(key);
    revision.set(revision() + 1);
    copied.set(false);
    if (locate) {
      filter.set("");
      reveal(key);
    }
  }
  function fold(key: string) {
    const next = new Set(expanded());
    if (!next.delete(key)) next.add(key);
    expanded.set(next);
  }
  function search(value: string) {
    filter.set(value);
    list?.scrollTo({ y: 0, animated: false });
    if (!value.trim()) reveal(selected());
  }

  async function sample() {
    if (disposed || !open() || !surface || reading) return;
    const run = epoch;
    reading = true;
    try {
      const origin = await surface.measure();
      if (!origin || disposed || run !== epoch) return;
      const { width: w, height: h } = origin.bounds.size;
      const entries = await Promise.all([...probes.values()].map(async (probe): Promise<Sample | undefined> => {
        try {
          const rect = await probe.ref.measure();
          if (!rect || !probes.has(probe.uid) || run !== epoch) return;
          const x = Math.round(rect.pagePosition.x - origin.pagePosition.x);
          const y = Math.round(rect.pagePosition.y - origin.pagePosition.y);
          const { width, height } = rect.bounds.size;
          if (width <= 0 || height <= 0 || x >= w || y >= h || x + width <= 0 || y + height <= 0) return;
          const meta = probe.fields;
          const id = meta.testID ?? "";
          const { parent, uid, kind, owner, line, path, label, site } = probe;
          return { source: { parent, uid, kind, owner, line, path, label, site }, x, y, width: Math.round(width), height: Math.round(height),
            id, name: meta.accessibilityLabel ?? "", role: meta.role ?? (parseGridCellID(id) ? "cell" : kind),
            style: summarize(meta.style), state: meta.disabled ? "disabled" : meta.selected ? "selected" : "" };
        } catch { return; }
      }));
      if (disposed || run !== epoch || !open()) return;
      const items = entries.filter((item): item is Sample => !!item).sort((a, b) => a.y - b.y || a.x - b.x);
      const hash = JSON.stringify(items.map(({ source, ...rest }) => [source.uid, rest]));
      if (hash === last) return;
      last = hash;
      const old = nodes().get(selected());
      rows.set(items);
      const tree = nodes();
      if (!tree.size) return;
      const next = new Set([...expanded()].filter(key => tree.has(key)));
      if (!old) for (const node of tree.values()) {
        if (["Window", "AppShell", "OrdersPage", "WorkbenchPage"].includes(node.kind) ||
            ["app-root", "app-shell"].includes(node.id)) next.add(node.key);
      }
      expanded.set(next);
      if (!tree.has(selected()) || (old?.id && tree.get(selected())?.id !== old.id)) {
        const replacement = old?.id && items.find(item => item.id === old.id);
        const initial = replacement || items.find(item => item.id === "orders-search") ||
          items.find(item => item.id.endsWith("-page")) || items[0];
        selected.set(String(initial.source.uid));
        reveal(selected());
      }
    } finally { reading = false; }
  }

  function at(point: Point) {
    const hits = rows().filter(r => point.x >= r.x && point.y >= r.y && point.x < r.x + r.width && point.y < r.y + r.height);
    const rank = (r: Sample) => r.id || r.name ? 0 : 1;
    const hit = hits.sort((a,b) => rank(a) - rank(b) || a.width*a.height - b.width*b.height)[0];
    return hit ? String(hit.source.uid) : "";
  }
  function toggle() { visible.set(!visible()); }
  function pick() {
    visible.set(true);
    hover.set("");
    preview.set("");
    settings.set(false);
    picking.set(!picking());
  }
  function bindKeys() {
    effect(() => {
      if (picking()) cleanup(keymap.bind("escape", pick, { when: "always" }));
    });
    effect(() => {
      const config = devToolsOptions();
      if (!config.enabled) return;
      if (config.shortcut) cleanup(keymap.bind(config.shortcut, toggle, { when: "always" }));
      if (config.pickShortcut) cleanup(keymap.bind(config.pickShortcut, pick, { when: "always" }));
    });
  }
  bindKeys();
  effect(() => {
    epoch++;
    if (!open()) {
      picking.set(false);
      hover.set("");
      settings.set(false);
      if (!devToolsOptions().enabled) {
        rows.set([]); last = ""; selected.set(""); filter.set(""); expanded.set(new Set());
      }
      return;
    }
    const timer = setInterval(() => { void sample(); }, 420);
    const ready = setTimeout(() => { void sample(); }, 60);
    cleanup(() => { clearInterval(timer); clearTimeout(ready); });
  });
  cleanup(() => {
    disposed = true;
    if (copyTimer) clearTimeout(copyTimer);
    if (scrollTimer) clearTimeout(scrollTimer);
  });
  function editKeys() {
    hotkey.set(devToolsOptions().shortcut ?? "");
    pickKey.set(devToolsOptions().pickShortcut ?? "");
    error.set(false);
    settings.set(!settings());
  }
  function applyKeys() {
    try {
      configureDevTools({ shortcut: hotkey().trim() || null, pickShortcut: pickKey().trim() || null });
      settings.set(false);
    } catch { error.set(true); }
  }
  const hint = (text: () => string, placement: "top" | "bottom" = "bottom") => (
    <Tooltip placement={placement} delay={320} offset={5}
      style={{ backgroundColor: t.text, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 6, maxWidth: 255 }}>
      <Text style={{ ...small, color: t.base }}>{text()}</Text>
    </Tooltip>
  );
  const withKey = (text: string, key: string | null) => key ? text + "    " + shortcut(key) : text;
  const tool = (id: string, icon: Glyph | (() => Glyph), label: () => string, press: () => void,
    help: () => string, active?: () => boolean) => (
    <Button testID={"dev-" + id} onPress={press} accessibilityLabel={label()} accessibilityHint={help()}
      selected={active?.()} tooltip={hint(help, id === "copy" ? "top" : "bottom")}
      style={{ width: 30, height: 30, borderRadius: 6, justifyContent: "center", alignItems: "center",
        backgroundColor: active?.() ? t.selected : "transparent" }}
      hoverStyle={{ backgroundColor: t.selected }} activeStyle={{ opacity: 0.65 }}
      focusVisibleStyle={{ borderWidth: 1, borderColor: t.accent }}>
      <InspectorIcon name={typeof icon === "function" ? icon() : icon} color={active?.() || (id === "copy" && copied()) ? t.accent : t.text} />
    </Button>
  );
  const action = (id: string, label: () => string, press: () => void, active = () => false) => (
    <Button testID={"dev-" + id} accessibilityLabel={label()} onPress={press}
      selected={id.startsWith("locale-") ? active() : undefined}
      style={{ borderRadius: 5, paddingHorizontal: 8, height: 27, justifyContent: "center",
        backgroundColor: active() ? t.accent : t.canvas }} hoverStyle={{ opacity: 0.76 }}>
      <Text style={{ ...small, fontWeight: "600", color: active() ? t.accentText : t.text }}>{label()}</Text>
    </Button>
  );
  const copy = async () => {
    const item = target();
    if (!item) return;
    const result = await Clipboard.writeText(item.id ? "id:" + item.id : item.path + ":" + item.line);
    if (disposed) return;
    copied.set(result === "written");
    if (copyTimer) clearTimeout(copyTimer);
    copyTimer = setTimeout(() => copied.set(false), 1500);
  };
  const cell = computed(() => parseGridCellID(target()?.id ?? ""));
  const detail = (label: InspectorKey, value: () => string, accent = false) => (
    <View style={{ flexDirection: "row", gap: 10 }}>
      <Text style={{ ...small, color: t.textSecondary, width: 72 }}>{tr(label)}</Text>
      <Text style={{ ...small, flex: 1, color: accent ? t.accent : t.text, fontWeight: accent ? "600" : "400" }}>{value()}</Text>
    </View>
  );
  const metric = (label: "X" | "Y" | "width" | "height", key: "x" | "y" | "width" | "height") => (
    <View style={{ flex: 1, flexDirection: "row", gap: 8, justifyContent: "center", alignItems: "center" }}>
      <Text style={{ ...small, color: t.textSecondary }}>{label === "X" || label === "Y" ? label : tr(label)}</Text>
      <Text style={{ ...font, fontWeight: "600", color: t.text }}>{String(target()?.[key] ?? "–")}</Text>
    </View>
  );
  const divider = () => <View style={{ width: 1, height: 15, backgroundColor: t.border }} />;
  const field = { height: 30, paddingHorizontal: 9, borderRadius: 5, ...font,
    borderWidth: 1, borderColor: t.border, backgroundColor: t.canvas, color: t.text, placeholderColor: t.textSecondary };
  const row = { flexDirection: "row", alignItems: "center", gap: 6 } as const;
  const narrow = () => !detached() && width() < 800;
  function Panel() {
    const panelWidth = signal(0);
    const wide = () => panelWidth() >= 800;
    const singleSource = signal(false);
    const codeVisible = () => wide() ? splitSource() : singleSource();
    function toggleSource() {
      if (wide()) splitSource.set(!splitSource());
      else singleSource.set(!singleSource());
      if (!codeVisible()) scrollToSelection();
    }
    // Keyboard bindings are scoped to the native window that owns them.
    if (detached()) bindKeys();
    cleanup(() => preview.set(""));
    scrollToSelection();
    return (
      <View testID="dev-inspector" onLayout={e => panelWidth.set(e.bounds.size.width)}
        style={{ width: detached() || narrow() ? "100%" : width() < 1220 ? 362 : 412, flexDirection: "row",
          height: narrow() ? "49%" : "100%", backgroundColor: t.base, borderLeftWidth: 1, borderColor: t.border }}>
        <View style={{ display: codeVisible() && !wide() ? "none" : "flex", flexDirection: "column", height: "100%",
          width: codeVisible() && wide() ? Math.max(360, Math.min(530, Math.round(panelWidth() * 0.37))) : "100%" }}>
        <View style={{ paddingHorizontal: 12, paddingVertical: 10, gap: 8, borderBottomWidth: 1, borderColor: t.border }}>
          <View style={{ ...row, gap: 2 }}>
            <View style={{ width: 7, height: 7, borderRadius: 4, marginRight: 5, backgroundColor: "#12b886" }} />
            <Text style={{ flex: 1, fontSize: 14, fontWeight: "700", color: t.text, numberOfLines: 1 }}>Maomi DevTools</Text>
            {tool("code", "code", () => codeVisible() ? tr("hideCode") : tr("viewCode"), toggleSource,
              () => codeVisible() ? tr("hideCodeHelp") : tr("viewCodeHelp"), codeVisible)}
            <If when={canMount("Window")}>
              {tool("detach", () => detached() ? "dock" : "detach", () => detached() ? tr("dock") : tr("detach"),
                () => detached.set(!detached()), () => detached() ? tr("dockHelp") : tr("detachHelp"))}
            </If>
            {tool("settings", "settings", () => tr("settings"), editKeys,
              () => settings() ? tr("hideSettings") : tr("showSettings"), settings)}
            {tool("close", "close", () => tr("close"), toggle, () => withKey(tr("closeHelp"), devToolsOptions().shortcut))}
          </View>
          <If when={settings()}>
            <View style={row}>
              <Text style={{ ...small, flex: 1, color: t.text }}>{tr("language")}</Text>
              {action("locale-auto", () => tr("followApp"), () => configureDevTools({ locale: "auto" }),
                () => devToolsOptions().locale === "auto")}
              {action("locale-zh", () => tr("zh"), () => configureDevTools({ locale: "zh-CN" }),
                () => devToolsOptions().locale === "zh-CN")}
              {action("locale-en", () => tr("en"), () => configureDevTools({ locale: "en-US" }),
                () => devToolsOptions().locale === "en-US")}
            </View>
            <Text testID="dev-mode" style={{ ...small, color: t.textSecondary }}>
              {tr("mode", { build: tr(isDebugMode() ? "devBuild" : "releaseBuild") })}
            </Text>
            <View style={row}>
              <Text style={{ ...small, color: t.text }}>{tr("toggle")}</Text>
              <Input testID="dev-toggle-key" accessibilityLabel={tr("toggleShortcut")} style={{ ...field, flex: 1 }}
                value={hotkey()} onChange={e => hotkey.set(e.value)} />
              <Text style={{ ...small, color: t.text }}>{tr("pick")}</Text>
              <Input testID="dev-pick-key" accessibilityLabel={tr("pickShortcut")} style={{ ...field, flex: 1 }}
                value={pickKey()} onChange={e => pickKey.set(e.value)} />
            </View>
            <If when={error()}><Text testID="dev-error" style={{ ...small, color: "#d35438" }}>{tr("invalidKey")}</Text></If>
            <View style={row}>
              {action("disable", () => tr("disable"), () => configureDevTools({ enabled: false }))}
              <View style={{ flex: 1 }} />
              {action("reset", () => tr("reset"), () => { hotkey.set("f12"); pickKey.set("mod+shift+c"); })}
              {action("apply", () => tr("apply"), applyKeys, () => true)}
            </View>
          </If>
          <View style={{ ...row, gap: 4 }}>
            {tool("pick", "pick", () => picking() ? tr("cancelPick") : tr("pickElement"), pick,
              () => picking() ? tr("cancelPick") + "    Esc" : withKey(tr("pickHelp"), devToolsOptions().pickShortcut), picking)}
            {tool("locate", "locate", () => tr("locate"), () => choose(selected(), true),
              () => tr("locateHelp"))}
            <View style={{ flex: 1, marginLeft: 3, justifyContent: "center" }}>
              <Input testID="dev-filter" accessibilityLabel={tr("search")} value={filter()} onChange={e => search(e.value)}
                placeholder={tr("searchHint")} style={{ ...field, paddingLeft: 31, paddingRight: filter() ? 32 : 9 }} />
              <View style={{ position: "absolute", left: 8, pointerEvents: "none" }}>
                <InspectorIcon name="search" size={16} color={t.textSecondary} />
              </View>
              <If when={!!filter()}>
                <View style={{ position: "absolute", right: 0 }}>
                  {tool("clear", "close", () => tr("clear"), () => search(""), () => tr("clearHelp"))}
                </View>
              </If>
            </View>
          </View>
        </View>
        <View style={{ ...row, gap: 2, paddingHorizontal: 12, paddingVertical: 4 }}>
          <Text style={{ ...small, color: t.text, fontWeight: "700", marginRight: 6 }}>{tr("tree")}</Text>
          <Text testID="dev-count" style={{ ...small, flex: 1, color: t.textSecondary }}>
            {filter().trim() ? tr(projection().hits === 1 ? "match" : "matches", { count: projection().hits }) : matches().length + " / " + nodes().size}
          </Text>
          <If when={!filter().trim()}>
            {tool("all", "compact", () => compact() ? tr("compact") : tr("full"),
              () => { compact.set(!compact()); reveal(selected()); },
              () => compact() ? tr("showFull") : tr("showCompact"), compact)}
            {divider()}
            {tool("expand", "expand", () => tr("expandAll"), () => expanded.set(new Set(nodes().keys())), () => tr("expandHelp"))}
            {tool("collapse", "collapse", () => tr("collapseAll"), () => { expanded.set(new Set()); list?.scrollTo({y: 0, animated: false}); },
              () => tr("collapseHelp"))}
          </If>
        </View>
        <Scroll testID="dev-list" role="tree" accessibilityLabel={tr("tree")} ref={node => { list = node; }} onLayout={e => { listHeight = e.bounds.size.height; }} style={{ flex: 1 }}
          contentStyle={{ paddingHorizontal: 5, paddingBottom: 8 }}>
          <If when={!matches().length}>
            <Text style={{ ...font, color: t.textSecondary, padding: 12 }}>{filter() ? tr("noMatches") : tr("loading")}</Text>
          </If>
          <Each of={matches()} key={line => line.node.key}>{line => (
            <View style={{ ...row, gap: 0, height: 27, paddingLeft: 2 + Math.min(14, line().depth) * 11,
              borderRadius: 4, backgroundColor: target()?.key === line().node.key ? t.selected : t.base }}>
              <If when={line().depth > 0}>
                <View accessibilityElementsHidden style={{ position: "absolute", pointerEvents: "none",
                  left: Math.min(14, line().depth) * 11, top: 0, width: 5, height: 14,
                  borderLeftWidth: 1, borderBottomWidth: 1, borderColor: t.border }} />
              </If>
              <If when={!!line().count && !filter().trim()}>
                <Button testID={"dev-fold-" + line().node.key} onPress={() => fold(line().node.key)}
                  tooltip={hint(() => tr(line().expanded ? "collapse" : "expand", { name: line().node.kind }))}
                  accessibilityLabel={tr(line().expanded ? "collapse" : "expand", { name: line().node.kind })}
                  style={{ width: 22, height: 26, alignItems: "center", justifyContent: "center", borderRadius: 3 }}
                  hoverStyle={{ backgroundColor: t.canvas }}>
                  <Text style={{ fontSize: 15, color: t.textSecondary }}>{line().expanded ? "⌄" : "›"}</Text>
                </Button>
              </If>
              <If when={!line().count || !!filter().trim()}><View style={{ width: 22 }} /></If>
              <View testID={"dev-node-" + line().node.key} role="treeitem" accessibilityLevel={line().depth + 1}
                accessibilityLabel={[line().node.kind, line().node.id, line().node.name].filter(Boolean).join(" ")}
                accessibilityState={{ selected: selected() === line().node.key, expanded: line().count ? line().expanded : undefined }}
                onMouseEnter={() => { if (!picking()) preview.set(line().node.key); }}
                onMouseLeave={() => preview.set("")}
                onPress={() => choose(line().node.key)}
                style={{ ...row, flex: 1, height: 26, borderRadius: 3, paddingRight: 6 }} hoverStyle={{ backgroundColor: t.canvas }}>
                <View style={{ width: 8, height: 8, borderRadius: line().node.measured ? 2 : 4,
                  borderWidth: 1.5, borderColor: line().node.measured ? t.accent : "#9b74d1" }} />
                <Text style={{ ...font, color: line().node.measured ? t.accent : t.text, fontWeight: "600", numberOfLines: 1 }}>{line().node.kind}</Text>
                <Text style={{ ...small, flex: 1, numberOfLines: 1, color: t.textSecondary }}>
                  {parseGridCellID(line().node.id)?.column || line().node.id || line().node.name}
                </Text>
                <If when={!!line().count}>
                  <Text style={{ ...small, color: t.textSecondary }}>{String(line().count)}</Text>
                </If>
              </View>
            </View>
          )}</Each>
        </Scroll>
        <View testID="dev-properties" style={{ height: detailsOpen() ? (narrow() ? "36%" : "37%") : 40,
          maxHeight: 310, backgroundColor: t.base, borderTopWidth: 1, borderColor: t.border }}>
          <View style={{ ...row, height: 39, paddingHorizontal: 9, backgroundColor: t.canvas }}>
            <View style={{ flex: 1, height: 30 }}>
              <Button testID="dev-details-toggle" expanded={detailsOpen()} onPress={() => {
                detailsOpen.set(!detailsOpen());
                if (detailsOpen()) scrollToSelection();
              }}
                accessibilityLabel={detailsOpen() ? tr("hideDetails") : tr("showDetails")}
                tooltip={hint(() => detailsOpen() ? tr("hideDetailsHelp") : tr("showDetails"), "top")}
                style={{ ...row, flex: 1, borderRadius: 5, paddingHorizontal: 4 }}
                hoverStyle={{ backgroundColor: t.selected }} focusVisibleStyle={{ borderWidth: 1, borderColor: t.accent }}>
                <InspectorIcon name={detailsOpen() ? "down" : "up"} color={t.textSecondary} size={16} />
              </Button>
              {/* UIA flattens button children. Keep the selection separately readable. */}
              <View style={{ ...row, position: "absolute", left: 26, right: 4, top: 0, bottom: 0, pointerEvents: "none" }}>
                <Text testID="dev-current" style={{ ...font, flexShrink: 1, color: t.text, fontWeight: "700", numberOfLines: 1 }}>
                  {target() ? target()?.owner + "   /   " + target()?.kind : tr("selectElement")}
                </Text>
                <Text style={{ ...small, flex: 1, color: t.textSecondary, numberOfLines: 1 }}>
                  {detailsOpen() ? "" : target()?.id ?? ""}
                </Text>
              </View>
            </View>
            <If when={!!target()}>
              {tool("copy", () => copied() ? "done" : "copy",
                () => copied() ? tr("copied") : target()?.id ? tr("copySelector") : tr("copyPosition"),
                () => { void copy(); }, () => copied() ? tr("copied") : target()?.id ? tr("copySelectorHelp") : tr("copyPositionHelp"))}
            </If>
          </View>
          <If when={detailsOpen() && !!target()}>
            <Scroll testID="dev-details-body" style={{ flex: 1 }} contentStyle={{ paddingHorizontal: 14, paddingVertical: 10, gap: 7 }}>
              {detail("id", () => target()?.id || tr("unset"), true)}
              {detail("semantics", () => [target() && roleName(target()!), target()?.name, stateName(target()?.state)].filter(Boolean).join("   ·   "))}
              <If when={!!cell()}>{detail("row", () => cell()?.row + "   /   " + cell()?.column)}</If>
              <View style={{ ...row, backgroundColor: t.canvas, borderRadius: 6, height: 34, borderWidth: 1, borderColor: t.border }}>
                {metric("X", "x")}{divider()}{metric("Y", "y")}{divider()}{metric("width", "width")}{divider()}{metric("height", "height")}
              </View>
              <If when={!target()?.measured}>{detail("layout", () => tr("bounds"))}</If>
              {detail("source", () => target()?.path + ":" + target()?.line)}
              <If when={!!target()?.style.length}>
                <View style={{ ...row, marginTop: 2 }}>
                  <Text style={{ ...small, fontWeight: "600", color: t.text }}>{tr("styles")}</Text>
                  <View style={{ flex: 1, height: 1, backgroundColor: t.border }} />
                </View>
                <View onLayout={e => styleWidth.set(e.bounds.size.width)} style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
                  <Each of={target()?.style ?? []} key={item => item.key}>{item => (
                    <View style={{ ...row, gap: 4, width: styleWidth() >= 374 ? Math.floor((styleWidth() - 6) / 2) : "100%",
                      backgroundColor: t.canvas, paddingHorizontal: 6, paddingVertical: 3, borderRadius: 5 }}>
                      <Text style={{ ...small, flex: 1, color: t.textSecondary }}>{item().key}</Text>
                      <If when={/^#([\da-f]{6}|[\da-f]{8})$/i.test(item().value)}>
                        <View style={{ width: 12, height: 12, borderWidth: 1, borderColor: t.border, borderRadius: 3,
                          backgroundColor: item().value }} />
                      </If>
                      <Text style={{ ...small, fontWeight: "600", color: t.text }}>{item().value}</Text>
                    </View>
                  )}</Each>
                </View>
              </If>
            </Scroll>
          </If>
        </View>
        <View style={{ ...row, paddingHorizontal: 12, height: 25, borderTopWidth: 1, borderColor: t.border }}>
          <Text style={{ ...small, flex: 1, color: t.textSecondary }}>{"main   /   " + props.route}</Text>
          <Text testID="dev-hotkey" style={{ ...small, color: t.textSecondary }}>{shortcut(devToolsOptions().shortcut) || tr("noKey")}</Text>
        </View>
        </View>
        <If when={codeVisible()}>
          <SourcePane node={nodes().get(selected())} caller={caller()} revision={revision()} close={toggleSource} />
        </If>
      </View>
    );
  }
  const highlight = () => nodes().get(preview()) ?? target();
  return <View testID="dev-workspace" onLayout={e => width.set(e.bounds.size.width)}
    style={{ flex: 1, flexDirection: width() < 800 ? "column" : "row" }}>
    <View ref={node => { surface = node; }} style={{ flex: 1, minWidth: 0, overflow: "hidden" }}>
      <MaomiTrace root origin={windowOrigin} label="main">
        <MaomiTrace origin={shellOrigin}>
          {props.children}
        </MaomiTrace>
      </MaomiTrace>
      <If when={open() && !!target()}>
        <View testID="dev-outline" accessibilityElementsHidden style={{ pointerEvents: "none", position: "absolute",
          left: highlight()?.x ?? 0, top: highlight()?.y ?? 0, width: highlight()?.width ?? 0, height: highlight()?.height ?? 0,
          borderWidth: 2, borderColor: "#0878ed", backgroundColor: "#1685fa1a", borderRadius: 3 }} />
        <View accessibilityElementsHidden style={{ pointerEvents: "none", position: "absolute", borderRadius: 4,
          backgroundColor: "#075eba", paddingHorizontal: 7, paddingVertical: 2,
          left: Math.max(0, highlight()?.x ?? 0), top: Math.max(0, (highlight()?.y ?? 0) - 24) }}>
          <Text style={{ ...small, color: "#ffffff" }}>{highlight()?.kind + "   " + highlight()?.width + " × " + highlight()?.height}</Text>
        </View>
      </If>
      <If when={picking()}>
        <View testID="dev-surface" style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0,
          backgroundColor: "#146fff05" }}
          onMouseMove={e => hover.set(at(e.position))} onMouseLeave={() => hover.set("")}
          onPress={e => choose(at(e.position), true)} />
      </If>
    </View>
    <If when={open() && !detached()}><Panel /></If>
    <If when={open() && detached()}>
      <Window id="maomi-inspector" title={"Maomi DevTools  ·  " + tr("tree")} parent="main"
        defaultSize={{ width: 1180, height: 820 }} minSize={{ width: 360, height: 480 }}
        restoreBounds activate closeOnPress={false} onClosePress={() => detached.set(false)}>
        <Panel />
      </Window>
    </If>
  </View>;
}
