import {
  cleanup, context, createAnimatedValue, effect, signal, Text, token, untracked, View,
  type Bounds, type JSX, type Point, type Size, type ViewStyle,
} from "nsh";
import { currentWindow, displays, Window, type WindowProps, type WindowRef } from "nsh/desktop";
import { canMount } from "../platform/features";
import { MotionView, type MotionPreset } from "../ui/design/motion";
import { useI18n } from "../ui/design/i18n";
import { CustomWindow } from "./custom-window";
import { usePersistentState } from "./persistence";
import { placeFloatingWindow, validFloatingAnchor, type FloatingAnchor } from "./floating-placement";

export interface FloatingWindowProps extends Pick<WindowProps, "id" | "onFocusChange" | "onOpenChange" | "taskbar"> {
  title: string;
  /** Controlled lifetime. Set false in onOpenChange when the host closes the window. */
  open: boolean;
  /** Hiding preserves the mounted content. */
  visible?: boolean;
  /** The owner must keep an external way to restore interaction. */
  interactive?: boolean;
  /** Let empty space pass clicks to other apps. Requires windows.overlay. */
  passThroughEmpty?: boolean;
  /** Draw a lightweight, non-interactive copy of the collapsed entry while dragging. */
  dragPreview?: () => JSX.Element;
  topmost?: boolean;
  /** Only the expanded panel accepts keyboard focus. */
  expanded?: boolean;
  defaultSize?: Size;
  defaultPosition?: Point;
  panelSize?: Size;
  snap?: boolean | number;
  /** Persist only the collapsed entry, never drafts or pass-through mode. */
  persistKey?: string;
  onPersistenceError?: (error: unknown) => void;
  onAnchorChange?: (anchor: FloatingAnchor) => void;
  transition?: MotionPreset;
  fallback?: JSX.Element;
  panel?: JSX.Element;
  children?: JSX.Element;
}

export interface FloatingHandleProps {
  label: string;
  testID?: string;
  style?: ViewStyle;
  /** Leave unset for a dedicated grip. Buttons belong beside the handle. */
  onPress?: () => void;
  children?: JSX.Element;
}

interface DragOwner {
  customPreview: boolean;
  setDragging(value: boolean): void;
  start(origin: Point): WindowRef | undefined;
  enabled(): boolean;
  move(origin: Point): void;
  frame(): Bounds;
}

const DragContext = context<DragOwner | null>(null);

/** A plain grip without a custom preview keeps native title-bar dragging. */
export function FloatingHandle(props: FloatingHandleProps) {
  const owner = DragContext();
  if (!props.onPress && !owner?.customPreview) {
    return (
      <View desktop={{ windowDrag: !!owner }} testID={props.testID}
        accessibilityLabel={props.label} style={props.style}>{props.children}</View>
    );
  }
  const pan = { x: createAnimatedValue(0), y: createAnimatedValue(0) };
  let moved = false;
  let preview: WindowRef | undefined;
  let start: Point | undefined;
  let offset: Point | undefined;
  function finish() {
    if (!start) return;
    preview?.close();
    preview = undefined;
    start = offset = undefined;
    owner?.setDragging(false);
    pan.x.set(0);
    pan.y.set(0);
  }
  cleanup(finish);
  effect(() => { if (!owner?.enabled()) finish(); });
  return (
    <View role={props.onPress ? "button" : undefined} accessibilityLabel={props.label} testID={props.testID}
      style={props.style}
      pan={owner ? pan : undefined} panActivation={{ activeOffsetX: 5, activeOffsetY: 5 }}
      onPressDown={() => { moved = false; }}
      onPanStart={event => {
        if (!owner?.enabled()) return;
        moved = true;
        start = owner.frame().origin;
        offset = { x: start.x - event.origin.x, y: start.y - event.origin.y };
        preview = owner.start({ x: start.x + event.translation.x, y: start.y + event.translation.y });
        owner.setDragging(true);
      }}
      onTouchMove={event => {
        // Keep the input surface stationary so page coordinates keep their original basis.
        if (preview && offset) preview.setBounds({ origin: { x: offset.x + event.pageX, y: offset.y + event.pageY } });
      }}
      onPanEnd={event => {
        const at = start;
        finish();
        if (at && owner?.enabled() && !event.cancelled) {
          owner.move({ x: at.x + event.translation.x, y: at.y + event.translation.y });
        }
      }}
      onPress={event => { if (!moved || !event.clickCount) props.onPress?.(); }}
    >{props.children}</View>
  );
}

function sameFrame(a: Bounds, b: Bounds) {
  // Hosts can round fractional points when changing DPI.
  return Math.abs(a.origin.x - b.origin.x) < 1 && Math.abs(a.origin.y - b.origin.y) < 1
    && Math.abs(a.size.width - b.size.width) < 1 && Math.abs(a.size.height - b.size.height) < 1;
}

function FloatingSession(props: FloatingWindowProps) {
  const initial = { origin: props.defaultPosition ?? { x: 80, y: 100 }, size: props.defaultSize ?? { width: 76, height: 76 } };
  const state = props.persistKey ? usePersistentState<FloatingAnchor>(props.persistKey, initial, {
    sync: false, validate: validFloatingAnchor,
  }) : undefined;
  if (state) effect(() => {
    const error = state.error();
    if (error) props.onPersistenceError?.(error);
  });
  function createSurface() {
    const placement = placeFloatingWindow(state?.value() ?? initial, displays(), { snap: props.snap });
    let anchor = placement.entry;
    let host: ReturnType<typeof currentWindow> | undefined;
    const interactive = () => props.interactive !== false;
    const pointerEvents = () => !interactive() ? "none" : props.passThroughEmpty ? "box-none" : "auto";
    const expanded = () => interactive() && !!props.expanded;
    const target = () => placeFloatingWindow(anchor, displays(), {
      panelSize: expanded() ? props.panelSize ?? { width: 360, height: 260 } : undefined,
      snap: props.snap,
    });
    const start = target().bounds;
    function commit(entry: FloatingAnchor) {
      if (sameFrame(anchor, entry) && anchor.displayId === entry.displayId
        && anchor.workArea && entry.workArea && sameFrame(anchor.workArea, entry.workArea)) return;
      anchor = entry;
      state?.set(entry);
      props.onAnchorChange?.(entry);
    }
    function Surface() {
      const win = currentWindow();
      host = win;
      const frame = () => win.state()?.bounds ?? target().bounds;
      const dragging = signal(false);
      const drag: DragOwner = {
        frame,
        setDragging: dragging.set,
        customPreview: !!props.dragPreview,
        enabled: () => props.visible !== false && interactive() && !expanded(),
        start(origin) {
          try {
            // Do not mount a second copy of the user's stateful children or their subscriptions.
            return Window.open(() => (
              <View accessibilityElementsHidden style={{ flex: 1, opacity: 0.82, pointerEvents: "none" }}>
                {props.dragPreview ? props.dragPreview() :
                  <View style={{ flex: 1, margin: 2, borderRadius: 16, borderWidth: 2,
                    borderColor: token("primary"), backgroundColor: token("muted") }} />}
              </View>
            ), {
              id: props.id + "-drag", title: props.title, kind: "panel", frame: "none", parent: win,
              defaultPosition: origin, defaultSize: anchor.size, transparent: true, shadow: false,
              pointerEvents: props.passThroughEmpty ? "none" : "auto",
              level: props.topmost === false ? "normal" : "floating", taskbar: false,
              focusable: false, activate: false, movable: false, resizable: false, closeOnBlur: false,
            });
          } catch (error) {
            // A host with a window-count limit can still move the entry on release.
            if ((error as { code?: string }).code !== "ERR_ACCESS_DENIED") throw error;
          }
        },
        move(origin) {
          if (expanded()) return;
          const next = placeFloatingWindow({ origin, size: anchor.size }, displays(), { snap: props.snap });
          win.setBounds(next.bounds);
          commit(next.entry);
        },
      };
      props.onAnchorChange?.(anchor);
      effect(() => {
        const next = target();
        untracked(() => {
          commit(next.entry);
          if (!sameFrame(next.bounds, frame())) win.setBounds(next.bounds);
        });
      });
      let editing = false;
      effect(() => {
        const show = props.visible !== false;
        const focus = expanded();
        win.set({ focusable: focus, pointerEvents: pointerEvents() });
        if (!show) win.hide();
        else if (focus) win.focus();
        else {
          // NSPanel can stay key after focusable becomes false. A non-activating
          // re-show gives the keyboard back without focusing the main window.
          if (editing) win.hide();
          win.show();
        }
        editing = show && focus;
      });
      return (
        <DragContext.Provider value={drag}>
          <If when={!expanded()}>
            <MotionView style={{ flex: 1 }} preset={props.transition ?? "fade"}>
              <View style={{ flex: 1, opacity: dragging() ? 0.32 : 1 }}>{props.children}</View>
            </MotionView>
          </If>
          <If when={expanded()}>
            <MotionView style={{ flex: 1 }} preset={props.transition ?? "fade"}>{props.panel}</MotionView>
          </If>
        </DragContext.Provider>
      );
    }
    return (
      <CustomWindow id={props.id} title={props.title} kind="panel" chrome={false} open
        defaultSize={start.size} defaultPosition={start.origin} transparent shadow={false}
        level={props.topmost === false ? "normal" : "floating"} taskbar={!!props.taskbar}
        activate={false} focusable={expanded()} pointerEvents={pointerEvents()}
        movable={!expanded()} resizable={false} minimizable={false} maximizable={false}
        closeOnBlur={false} closeOnEscape={false} onOpenChange={props.onOpenChange} onFocusChange={props.onFocusChange}
        onBoundsChange={({ bounds }) => {
          // Ignore stale panel resize notifications after a quick expand/collapse.
          if (expanded() || sameFrame(anchor, bounds)
            || Math.abs(anchor.size.width - bounds.size.width) >= 1
            || Math.abs(anchor.size.height - bounds.size.height) >= 1) return;
          const next = placeFloatingWindow(bounds, displays(), { snap: props.snap });
          commit(next.entry);
          if (!sameFrame(next.bounds, bounds)) host?.setBounds(next.bounds);
        }}>
        <Surface />
      </CustomWindow>
    );
  }
  return <If when={!state || state.ready()}>{() => untracked(createSurface)}</If>;
}

export function FloatingWindow(props: FloatingWindowProps) {
  const i18n = useI18n();
  if (!canMount("Window")) {
    return (
      <If when={props.open && props.visible !== false}>
        {props.fallback ?? <Text style={{ color: token("muted-foreground") }}>
          {i18n.locale().startsWith("zh") ? "当前宿主不支持独立桌面悬浮窗。" : "Desktop floating windows are unavailable on this host."}
        </Text>}
      </If>
    );
  }
  return <If when={props.open}><FloatingSession {...props} /></If>;
}
