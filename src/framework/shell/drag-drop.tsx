import {
  View, cleanup, context, createAnimatedValue, effect, keymap, signal, type JSX, type PanEvent,
  type ViewProps, type ViewRef,
} from "nsh";
import { useComponentStyles, useProviderStyles } from "../ui/design/component-styles";
import { usePageActive } from "../foundation/page-active";
import { focusRing, styledChildren, tw, type TailwindProps } from "../ui/design/tailwind";
import { useWindowContext } from "./window-context";

export type DragOperation = "move" | "copy" | "link";
export interface DragData<T = unknown> {
  type: string;
  value: T;
  operation: DragOperation;
}
export interface DragDropProviderProps extends TailwindProps {
  children?: JSX.Element;
}
export interface DraggableProps extends TailwindProps {
  type: string;
  value: unknown;
  operation?: DragOperation;
  disabled?: boolean;
  label: string;
  preview?: JSX.Element;
  draggingClass?: string;
  onDragStart?: (data: DragData) => void;
  onDragEnd?: (data: DragData, dropped: boolean) => void;
  children?: JSX.Element;
  testID?: string;
}
export interface DropZoneProps extends TailwindProps {
  id: string;
  label: string;
  accept?: string | readonly string[];
  canDrop?: (data: DragData) => boolean;
  onDrop?: (data: DragData) => void;
  onFileDrop?: ViewProps["onFileDrop"];
  onFileDragEnter?: ViewProps["onFileDragEnter"];
  onFileDragLeave?: ViewProps["onFileDragLeave"];
  disabled?: boolean;
  overClass?: string;
  children?: JSX.Element;
  testID?: string;
}

interface Session {
  data: DragData;
  windowId?: string;
  pointer: boolean;
  end(dropped: boolean): void;
}
interface Zone {
  props: DropZoneProps;
  node?: ViewRef;
  accepts(session: Session): boolean;
}
interface DragScope {
  zones: Set<Zone>;
  active(): Session | undefined;
  over(): Zone | undefined;
  hover(zone?: Zone): void;
  begin(session: Session): void;
  finish(zone?: Zone): void;
}
const DragContext = context<DragScope | null>(null);

function scopeForDrag() {
  const scope = DragContext();
  if (!scope) throw new Error("Drag and drop requires a DragDropProvider");
  return scope;
}

export function useDragDrop() {
  const scope = scopeForDrag();
  return {
    data: () => scope.active()?.data,
    over: () => scope.over()?.props.id,
    cancel: () => scope.finish(),
  };
}

export function DragDropProvider(source: DragDropProviderProps) {
  const props = useProviderStyles("DragDropProvider", source);
  const active = signal<Session>();
  const over = signal<Zone>();
  const zones = new Set<Zone>();
  function finish(zone?: Zone) {
    const session = active();
    if (!session) return;
    const drop = zone && zones.has(zone) && zone.accepts(session) ? zone.props.onDrop : undefined;
    active.set(undefined);
    over.set(undefined);
    try {
      drop?.(session.data);
    } finally {
      session.end(!!drop);
    }
  }
  const scope: DragScope = {
    zones, active, over, finish,
    hover: zone => over.set(zone),
    begin: session => active.set(session),
  };
  effect(() => {
    if (active()) return keymap.bind("escape", () => finish(), { when: "always" });
  });
  cleanup(() => finish());
  return DragContext.Provider({ value: scope, get children() { return styledChildren(props); } });
}

// Measurements use the same surface coordinates as the native pan gesture.
async function measureTargets(scope: DragScope, session: Session) {
  const targets = [...scope.zones].filter(zone => zone.accepts(session));
  return Promise.all(targets.map(async zone => ({ zone, frame: await zone.node?.measure() })));
}

function hit(targets: Awaited<ReturnType<typeof measureTargets>>, x: number, y: number) {
  // Give the smallest enclosing zone priority when drop zones are nested.
  let area = Infinity;
  let found: Zone | undefined;
  for (const { zone, frame } of targets) {
    if (!frame) continue;
    const { width, height } = frame.bounds.size;
    const origin = frame.pagePosition;
    if (x < origin.x || y < origin.y || x >= origin.x + width || y >= origin.y + height) continue;
    if (width * height <= area) {
      area = width * height;
      found = zone;
    }
  }
  return found;
}

export function Draggable(source: DraggableProps) {
  const props = useComponentStyles("Draggable", source, "draggingClass");
  const scope = scopeForDrag();
  const windowId = useWindowContext()?.id;
  const pageActive = usePageActive();
  const x = createAnimatedValue(0);
  const y = createAnimatedValue(0);
  const disabled = () => props.disabled || !pageActive();
  let session: Session | undefined;
  let targets: Awaited<ReturnType<typeof measureTargets>> = [];
  let pointerX = 0;
  let pointerY = 0;
  const dragging = () => !!scope.active() && scope.active() === session;
  const moving = () => dragging() && scope.active()?.pointer;

  function hover() {
    const zone = hit(targets, pointerX, pointerY);
    scope.hover(zone && session && scope.zones.has(zone) && zone.accepts(session) ? zone : undefined);
  }
  function start(event?: PanEvent) {
    if (disabled()) return;
    scope.finish();
    const data = { type: props.type, value: props.value, operation: props.operation ?? "move" };
    const current: Session = {
      data, windowId, pointer: !!event,
      end(dropped) {
        session = undefined;
        targets = [];
        x.set(0);
        y.set(0);
        props.onDragEnd?.(data, dropped);
      },
    };
    session = current;
    scope.begin(current);
    props.onDragStart?.(data);
    if (event) {
      pointerX = event.origin.x + event.translation.x;
      pointerY = event.origin.y + event.translation.y;
      void measureTargets(scope, current).then(result => {
        if (current !== scope.active()) return;
        targets = result;
        hover();
      });
    }
  }
  async function release(event: PanEvent) {
    const current = session;
    if (!current?.pointer) return;
    if (event.cancelled || disabled()) return scope.finish();
    const frames = await measureTargets(scope, current);
    if (current !== scope.active()) return;
    scope.finish(hit(frames, event.origin.x + event.translation.x, event.origin.y + event.translation.y));
  }
  effect(() => {
    if (disabled() && dragging()) scope.finish();
  });
  cleanup(() => { if (dragging()) scope.finish(); });
  return (
    <View testID={props.testID} role="button" accessibilityLabel={props.label} disabled={disabled()}
      accessibilityState={{ selected: dragging(), disabled: disabled() }}
      class={tw(dragging() ? props.draggingClass : undefined, tw(props, focusRing))}
      pan={disabled() ? undefined : { x, y }}
      onPanStart={start} onPanEnd={release}
      onTouchMove={event => {
        if (!moving()) return;
        pointerX = event.pageX;
        pointerY = event.pageY;
        hover();
      }}
      onPress={() => dragging() ? scope.finish() : start()}
      style={{ zIndex: moving() ? 1 : 0, transform: moving() && !("preview" in props) ? [{ translateX: x }, { translateY: y }] : undefined }}>
      {props.children}
      <If when={moving() && "preview" in props}>
        <View style={{ position: "absolute", left: 0, top: 0, pointerEvents: "none",
          transform: [{ translateX: x }, { translateY: y }] }}>{props.preview}</View>
      </If>
    </View>
  );
}

export function DropZone(source: DropZoneProps) {
  const props = useComponentStyles("DropZone", source, "overClass");
  const scope = scopeForDrag();
  const windowId = useWindowContext()?.id;
  const pageActive = usePageActive();
  const fileOver = signal(false);
  const disabled = () => props.disabled || !pageActive();
  const zone: Zone = {
    props,
    accepts({ data, windowId: from }) {
      if (disabled() || windowId !== from || !props.onDrop) return false;
      const accept = props.accept;
      if (typeof accept === "string" ? accept !== data.type : accept && !accept.includes(data.type)) return false;
      return props.canDrop?.(data) ?? true;
    },
  };
  scope.zones.add(zone);
  const available = () => {
    const current = scope.active();
    return !!current && zone.accepts(current);
  };
  effect(() => {
    if (disabled()) fileOver.set(false);
    if (!available() && scope.over() === zone) scope.hover();
  });
  cleanup(() => {
    scope.zones.delete(zone);
    if (scope.over() === zone) scope.hover();
  });
  const files = () => !disabled() && !!props.onFileDrop;
  return (
    <View ref={node => { zone.node = node; }} testID={props.testID}
      role={available() ? "button" : undefined} accessibilityLabel={props.label}
      class={tw(fileOver() || scope.over() === zone ? props.overClass : undefined, tw(props, focusRing))}
      onFocus={() => { if (available()) scope.hover(zone); }}
      onBlur={() => { if (scope.over() === zone) scope.hover(); }}
      onPress={available() ? () => scope.finish(zone) : undefined}
      onFileDragEnter={files() ? event => { fileOver.set(true); props.onFileDragEnter?.(event); } : undefined}
      onFileDragLeave={files() ? () => { fileOver.set(false); props.onFileDragLeave?.(); } : undefined}
      onFileDrop={files() ? event => { fileOver.set(false); props.onFileDrop?.(event); } : undefined}>
      {props.children}
    </View>
  );
}

/** Return a reordered copy. Both indices refer to positions in the full list. */
export function moveItem<T>(items: readonly T[], from: number, to: number): T[] {
  for (const index of [from, to]) {
    if (!Number.isInteger(index) || index < 0 || index >= items.length) throw new RangeError("Invalid item index");
  }
  const result = items.slice();
  const [item] = result.splice(from, 1);
  result.splice(to, 0, item);
  return result;
}
