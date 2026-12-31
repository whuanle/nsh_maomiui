import {
  context, createAnimatedValue, effect, signal, Text, token, untracked, View,
  type Bounds, type JSX, type Point, type Size, type ViewStyle,
} from "nsh";
import { currentWindow, displays, type WindowProps } from "nsh/desktop";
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
  /** Leave unset for a native move handle. Buttons belong beside the handle. */
  onPress?: () => void;
  children?: JSX.Element;
}

interface DragOwner {
  move(origin: Point): void;
  frame(): Bounds;
}

const DragContext = context<DragOwner | null>(null);

/** A dedicated toolbar grip uses native drag. A clickable pet/ball has a pan threshold. */
export function FloatingHandle(props: FloatingHandleProps) {
  const owner = DragContext();
  if (!props.onPress) {
    return (
      <View desktop={{ windowDrag: !!owner }} testID={props.testID}
        accessibilityLabel={props.label} style={props.style}>{props.children}</View>
    );
  }
  const pan = { x: createAnimatedValue(0), y: createAnimatedValue(0) };
  const dragging = signal(false);
  let moved = false;
  return (
    <View role="button" accessibilityLabel={props.label} testID={props.testID}
      style={{ ...props.style, opacity: dragging() ? 0.65 : props.style?.opacity }}
      pan={owner ? pan : undefined} panActivation={{ activeOffsetX: 5, activeOffsetY: 5 }}
      onPressDown={() => { moved = false; }}
      onPanStart={() => {
        dragging.set(true);
        moved = true;
      }}
      onPanEnd={event => {
        // Pan translation is relative to the surface. Keep it stationary
        // until release so the platform measures one stable displacement.
        if (owner && dragging() && !event.cancelled) {
          const at = owner.frame().origin;
          owner.move({ x: at.x + event.translation.x, y: at.y + event.translation.y });
        }
        dragging.set(false);
        pan.x.set(0);
        pan.y.set(0);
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
      const drag: DragOwner = {
        frame,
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
        win.set({ focusable: focus, pointerEvents: interactive() ? "auto" : "none" });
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
            <MotionView style={{ flex: 1 }} preset={props.transition ?? "fade"}>{props.children}</MotionView>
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
        activate={false} focusable={expanded()} pointerEvents={interactive() ? "auto" : "none"}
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
