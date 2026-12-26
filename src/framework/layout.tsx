import { cleanup, context, horizontalSizeClass, platform, safeArea, signal, Storage, token, windowSize,
  type Bounds, type JSX, type ViewStyle } from "nsh";
import {
  ResizablePanel as NativePanel, ResizablePanelGroup as NativeGroup,
  SplitView as NativeSplit, type ColumnVisibility,
} from "nsh/base";

/** Window width in points, excluding system UI and a margin on each side. */
export function availableWidth(margin = 0) {
  return Math.max(0, windowSize().width - safeArea().left - safeArea().right - 2 * margin);
}

/** Bind onLayout to a stretch container, then read width() in responsive styles. */
export function useLayoutWidth() {
  const measured = signal<number | undefined>(undefined);
  return {
    width: () => measured() ?? availableWidth(),
    onLayout: ({ bounds }: { bounds: Bounds }) => measured.set(bounds.size.width),
  };
}

// Storage serializes requests. A gesture during startup wins over a late read.
function preference<T>(key: string | undefined, initial: T, valid: (value: T) => boolean) {
  const value = signal(initial);
  let stale = false;
  cleanup(() => { stale = true; });
  if (key) {
    void Storage.getItem(key).then(raw => {
      if (!stale && raw !== null) {
        const stored = JSON.parse(raw);
        if (valid(stored)) value.set(stored);
      }
    }).catch(() => { /* Malformed or inaccessible preferences leave defaults intact. */ });
  }
  function set(next: T) {
    stale = true;
    value.set(next);
    if (key) void Storage.setItem(key, JSON.stringify(next)).catch(() => {
      // A storage quota failure must not undo a drag.
    });
  }
  return { value, set };
}

interface PanelLayout {
  sizes: (number | null)[];
  collapsed: boolean[];
}

export interface ResizablePanelProps {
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

export interface ResizablePanelGroupProps {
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

export function ResizablePanel(props: ResizablePanelProps) {
  const panel = PanelContext()?.(props);
  return (
    <NativePanel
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

export function ResizablePanelGroup(props: ResizablePanelGroupProps) {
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
        axis={props.direction ?? "horizontal"}
        disabled={props.disabled}
        testID={props.testID}
        style={props.style}
        onLayout={props.onLayout}
        handleStyle={{ backgroundColor: token("border") }}
        handleThumbStyle={{ height: 20, width: 3, backgroundColor: token("muted-foreground") }}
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

export interface SplitViewProps {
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

export function SplitView(props: SplitViewProps) {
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

  // NSH 0.8.1's SplitView exposes visibility only. Keep its platform navigation
  // unless a desktop caller requests explicit widths, drag reports or restore.
  if (platform.os === "ios" || platform.os === "android"
    || !(props.persistKey || props.sidebarWidth || props.contentWidth || props.detailMinWidth || props.onLayoutChange)) {
    return (
      <NativeSplit
        testID={props.testID}
        style={props.style}
        columnVisibility={visibility()}
        sidebar={props.sidebar}
        content={props.content}
        detail={props.detail}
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
      testID={props.testID} style={props.style}
      onLayout={layout.onLayout}
      persistKey={props.persistKey && `split.${props.persistKey}`}
      handleAccessibilityLabel={props.handleAccessibilityLabel}
      onLayoutChange={props.onLayoutChange}
    >
      <ResizablePanel
        fixed={!compact()} visible={sidebar()} defaultSize={props.sidebarWidth?.ideal ?? 320}
        minSize={compact() ? undefined : props.sidebarWidth?.min} maxSize={compact() ? undefined : props.sidebarWidth?.max}
      >{props.sidebar}</ResizablePanel>
      {hasMiddle ? (
        <ResizablePanel
          fixed={!compact()} visible={visibility() !== "detailOnly" && (!compact() || !sidebar())}
          defaultSize={props.contentWidth?.ideal ?? 320}
          minSize={compact() ? undefined : props.contentWidth?.min} maxSize={compact() ? undefined : props.contentWidth?.max}
        >{middle}</ResizablePanel>
      ) : null}
      <ResizablePanel visible={!compact() || visibility() === "detailOnly"} minSize={compact() ? undefined : props.detailMinWidth}>
        {props.detail}
      </ResizablePanel>
    </ResizablePanelGroup>
  );
}
