import { useStateStorage, type StateStorage } from "../../platform/storage";
import { useComponentStyles } from "../design/component-styles";
import { tw, type TailwindProps } from "../design/tailwind";
import { componentPalette, type ComponentColor } from "../design/variants";
import { useTheme } from "../design/theme";
import { cleanup, context, horizontalSizeClass, platform, signal, token, View,
  type Bounds, type JSX, type ViewStyle } from "nsh";
import {
  ResizablePanel as NativePanel, ResizablePanelGroup as NativeGroup,
  SplitView as NativeSplit, type ColumnVisibility,
} from "nsh/base";
import { availableWidth } from "../../platform/viewport";

export { availableWidth } from "../../platform/viewport";

/** Bind onLayout to a stretch container, then read width() in responsive styles. */
export function useLayoutWidth() {
  const measured = signal<number | undefined>(undefined);
  return {
    width: () => measured() ?? availableWidth(),
    onLayout: ({ bounds }: { bounds: Bounds }) => measured.set(bounds.size.width),
  };
}

// Multiple panels can share a key across owners. Injected stores may finish writes out of order.
const preferenceWrites = new WeakMap<StateStorage, Map<string, Promise<void>>>();

function savePreference(storage: StateStorage, key: string, raw: string) {
  let writes = preferenceWrites.get(storage);
  if (!writes) {
    writes = new Map();
    preferenceWrites.set(storage, writes);
  }
  const pending = Promise.resolve(writes.get(key))
    .then(() => storage.setItem(key, raw))
    .catch(() => { /* Keep the gesture and allow the next save to retry. */ })
    .finally(() => {
      if (writes.get(key) === pending) writes.delete(key);
    });
  writes.set(key, pending);
}

// A gesture during startup wins over a late read.
function preference<T>(key: string | undefined, initial: T, valid: (value: T) => boolean) {
  const storage = useStateStorage();
  const value = signal(initial);
  let stale = false;
  cleanup(() => { stale = true; });
  if (key) {
    const pending = preferenceWrites.get(storage)?.get(key);
    void Promise.resolve(pending).then(() => storage.getItem(key)).then(raw => {
      if (!stale && raw !== null) {
        const stored = JSON.parse(raw);
        if (valid(stored)) value.set(stored);
      }
    }).catch(() => { /* Malformed or inaccessible preferences leave defaults intact. */ });
  }
  function set(next: T) {
    stale = true;
    value.set(next);
    if (key) savePreference(storage, key, JSON.stringify(next));
  }
  return { value, set };
}

interface PanelLayout {
  sizes: (number | null)[];
  collapsed: boolean[];
}

export interface ResizablePanelProps extends TailwindProps {
  color?: ComponentColor;
  variant?: "plain" | "filled" | "outlined";
  size?: number;
  defaultSize?: number;
  minSize?: number;
  maxSize?: number;
  fixed?: boolean;
  visible?: boolean;
  collapsed?: boolean;
  defaultCollapsed?: boolean;
  onCollapsedChange?: (collapsed: boolean) => void;
  onSizeChange?: (size: number) => void;
  children?: JSX.Element;
  testID?: string;
}

interface HandleProps {
  handleClass?: string;
  handleThumbClass?: string;
  handleColor?: ComponentColor;
  handleVariant?: "line" | "grip" | "hover";
}

export interface ResizablePanelGroupProps extends TailwindProps, HandleProps {
  direction?: "horizontal" | "vertical";
  onLayout?: (event: { bounds: Bounds }) => void;
  /** Preferred sizes in points, in child order. Keep hidden panels in the array. */
  layout?: readonly number[];
  persistKey?: string;
  disabled?: boolean;
  handleAccessibilityLabel?: string;
  /** With a complete layout, returns all sizes in child order, including hidden
   * panels. Otherwise reports native drag results in visible order. */
  onLayoutChange?: (layout: readonly number[]) => void;
  groupRef?: (group: { toggle(index: number): void }) => void;
  /** Use a fixed sequence of direct ResizablePanel children. Toggle visible or
   * collapsed instead of inserting, removing or reordering mounted panels. */
  children?: JSX.Element;
  testID?: string;
  style?: ViewStyle;
}

const PanelContext = context<null | ((panel: ResizablePanelProps) => { size(): number | undefined; collapsed(): boolean })>(null);

export function ResizablePanel(source: ResizablePanelProps) {
  const props = useComponentStyles("ResizablePanel", source);
  const panel = PanelContext()?.(props);
  const theme = useTheme();
  const surface = (): ViewStyle | undefined => {
    if (!props.variant || props.variant === "plain") return undefined;
    const palette = props.color && componentPalette(props.color, theme.appearance === "highContrast");
    return props.variant === "filled"
      ? { backgroundColor: palette?.fill ?? token("secondary") }
      : { borderWidth: 1, borderColor: palette?.ink ?? token("border"), borderRadius: token("radius") };
  };
  return (
    <NativePanel
      class={tw(props)}
      style={surface()}
      testID={props.testID}
      size={props.size ?? panel?.size() ?? props.defaultSize}
      minSize={props.minSize}
      maxSize={props.maxSize}
      fixed={props.fixed}
      visible={props.visible !== false && !(props.collapsed ?? panel?.collapsed() ?? props.defaultCollapsed)}
      onResize={({ size }) => props.onSizeChange?.(size)}
    >
      {props.children}
    </NativePanel>
  );
}

export function ResizablePanelGroup(source: ResizablePanelGroupProps) {
  const props = useComponentStyles("ResizablePanelGroup", source, "handleClass", "handleThumbClass");
  const theme = useTheme();
  const accent = () => props.handleColor && componentPalette(props.handleColor, theme.appearance === "highContrast").ink;
  const panels: ResizablePanelProps[] = [];
  const memory = preference<PanelLayout>(
    props.persistKey && `maomi.panels.v1.${props.persistKey}`,
    { sizes: [], collapsed: [] },
    data => Array.isArray(data?.sizes) && Array.isArray(data.collapsed)
      && data.sizes.length === panels.length && data.collapsed.length === panels.length
      && data.sizes.every(n => n === null || (Number.isFinite(n) && n >= 0))
      && data.collapsed.every(flag => typeof flag === "boolean"),
  );
  const size = (index: number) => props.layout?.[index] ?? memory.value().sizes[index] ?? undefined;
  const collapsed = (index: number) => panels[index].collapsed ?? memory.value().collapsed[index]
    ?? panels[index].defaultCollapsed ?? false;
  const register = (panel: ResizablePanelProps) => {
    panels.push(panel);
    cleanup(() => panels.splice(panels.indexOf(panel), 1));
    return {
      size: () => size(panels.indexOf(panel)),
      collapsed: () => collapsed(panels.indexOf(panel)),
    };
  };

  // NSH reports only the visible panels. Preserve the sizes of hidden siblings.
  function save(visibleSizes?: number[], toggle?: number) {
    let next = 0;
    const flags = panels.map((panel, i) => i === toggle ? !collapsed(i) : collapsed(i));
    const sizes = panels.map((panel, i) => {
      if (visibleSizes && !flags[i] && panel.visible !== false) return visibleSizes[next++];
      return panel.size ?? size(i) ?? panel.defaultSize ?? null;
    });
    memory.set({ sizes, collapsed: flags });
    return sizes;
  }

  props.groupRef?.({
    toggle(index) {
      const panel = panels[index];
      if (!panel || props.disabled) return;
      const next = !collapsed(index);
      if (panel.collapsed === undefined) save(undefined, index);
      panel.onCollapsedChange?.(next);
    },
  });
  return (
    <PanelContext.Provider value={register}>
      <NativeGroup
        class={tw(props)}
        axis={props.direction ?? "horizontal"}
        disabled={props.disabled}
        testID={props.testID}
        style={props.style}
        onLayout={props.onLayout}
        handleClass={tw(props.handleClass)}
        handleStyle={{ backgroundColor: props.handleVariant === "line" ? accent() ?? token("border") : token("border") }}
        handleThumbClass={tw(props.handleThumbClass, props.handleVariant === "hover"
          ? "opacity-0! group-hover:opacity-100! group-active:opacity-100!" : undefined)}
        handleThumbStyle={props.handleVariant === "line" ? undefined :
          { height: 20, width: 3, backgroundColor: accent() ?? token("muted-foreground") }}
        handleAccessibilityLabel={props.handleAccessibilityLabel}
        onResize={({ sizes }) => {
          const all = save(sizes);
          // A controlled parent can pass this array straight back as layout.
          const complete = props.layout?.length === panels.length && all.every(n => typeof n === "number");
          props.onLayoutChange?.(complete ? all : sizes);
        }}
      >
        {props.children}
      </NativeGroup>
    </PanelContext.Provider>
  );
}

interface ColumnWidth {
  min?: number;
  ideal?: number;
  max?: number;
}

export interface SplitViewProps extends TailwindProps, HandleProps {
  sidebarClass?: string;
  contentClass?: string;
  detailClass?: string;
  visibility?: ColumnVisibility;
  defaultVisibility?: ColumnVisibility;
  onVisibilityChange?: (visibility: ColumnVisibility) => void;
  splitRef?: (split: { visibility(): ColumnVisibility; setVisibility(visibility: ColumnVisibility): void }) => void;
  sidebar?: JSX.Element;
  content?: JSX.Element;
  detail?: JSX.Element;
  /** Desktop column bounds and persisted widths opt into native resize handles. */
  sidebarWidth?: ColumnWidth;
  contentWidth?: ColumnWidth;
  detailMinWidth?: number;
  persistKey?: string;
  onLayoutChange?: (layout: readonly number[]) => void;
  handleAccessibilityLabel?: string;
  testID?: string;
  style?: ViewStyle;
}

export function SplitView(source: SplitViewProps) {
  const props = useComponentStyles("SplitView", source,
    "sidebarClass", "contentClass", "detailClass", "handleClass", "handleThumbClass");
  const memory = preference<ColumnVisibility>(
    props.persistKey && `maomi.split.v1.${props.persistKey}`,
    props.defaultVisibility ?? "automatic",
    value => ["automatic", "all", "doubleColumn", "detailOnly"].includes(value),
  );
  const visibility = () => props.visibility ?? memory.value();
  function setVisibility(next: ColumnVisibility) {
    if (props.visibility === undefined) memory.set(next);
    props.onVisibilityChange?.(next);
  }
  props.splitRef?.({ visibility, setVisibility });

  // Keep native navigation on mobile. Desktop panels also report drag sizes
  // and support persisted widths and custom handles.
  if (platform.os === "ios" || platform.os === "android"
    || !(props.persistKey || props.sidebarWidth || props.contentWidth || props.detailMinWidth || props.onLayoutChange)) {
    const column = (key: "sidebar" | "content" | "detail") => {
      const part = `${key}Class` as const;
      if (!(part in props) || !(key in props)) return props[key];
      return <View class={tw(props[part])} style={{ flex: 1 }}>{props[key]}</View>;
    };
    return (
      <NativeSplit
        class={tw(props)}
        testID={props.testID}
        style={props.style}
        columnVisibility={visibility()}
        sidebarWidth={props.sidebarWidth}
        contentWidth={props.contentWidth}
        sidebar={column("sidebar")}
        content={column("content")}
        detail={column("detail")}
        onColumnVisibilityChange={({ columnVisibility }) => setVisibility(columnVisibility)}
      />
    );
  }
  const layout = useLayoutWidth();
  const middle = props.content;
  const hasMiddle = middle != null;
  const sidebar = () => visibility() !== "detailOnly" && !(hasMiddle && visibility() === "doubleColumn");
  const compact = () => {
    const required = (sidebar() ? props.sidebarWidth?.min ?? 0 : 0) + (hasMiddle ? props.contentWidth?.min ?? 0 : 0)
      + (props.detailMinWidth ?? 0);
    return horizontalSizeClass() === "compact" || layout.width() < Math.max(600, required);
  };
  return (
    <ResizablePanelGroup
      class={props.class} classList={props.classList}
      handleColor={props.handleColor} handleVariant={props.handleVariant}
      handleClass={props.handleClass} handleThumbClass={props.handleThumbClass}
      testID={props.testID} style={props.style}
      onLayout={layout.onLayout}
      persistKey={props.persistKey && `split.${props.persistKey}`}
      handleAccessibilityLabel={props.handleAccessibilityLabel}
      onLayoutChange={props.onLayoutChange}
    >
      <ResizablePanel
        class={props.sidebarClass}
        fixed={!compact()} visible={sidebar()} defaultSize={props.sidebarWidth?.ideal ?? 320}
        minSize={compact() ? undefined : props.sidebarWidth?.min} maxSize={compact() ? undefined : props.sidebarWidth?.max}
      >{props.sidebar}</ResizablePanel>
      {hasMiddle ? (
        <ResizablePanel
          class={props.contentClass}
          fixed={!compact()} visible={visibility() !== "detailOnly" && (!compact() || !sidebar())}
          defaultSize={props.contentWidth?.ideal ?? 320}
          minSize={compact() ? undefined : props.contentWidth?.min} maxSize={compact() ? undefined : props.contentWidth?.max}
        >{middle}</ResizablePanel>
      ) : null}
      <ResizablePanel class={props.detailClass} visible={!compact() || visibility() === "detailOnly"} minSize={compact() ? undefined : props.detailMinWidth}>
        {props.detail}
      </ResizablePanel>
    </ResizablePanelGroup>
  );
}
