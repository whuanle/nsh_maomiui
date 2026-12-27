import {
  Keyboard, View, cleanup, context, effect, keyboardFrame, keymap, signal, untracked,
  type JSX, type ViewRef,
} from "nsh";
import { useComponentStyles } from "../design/component-styles";
import { usePageActive } from "../../foundation/page-active";
import { tw, type TailwindProps } from "../design/tailwind";

export interface FocusItemOptions {
  focusId?: string;
  focusOrder?: number;
  disabled?: boolean;
}

export interface FocusManager {
  current(): string | undefined;
  focus(id: string): boolean;
  next(): boolean;
  previous(): boolean;
  first(): boolean;
  last(): boolean;
  reveal(): void;
}

export interface FocusScopeProps extends TailwindProps {
  autoFocus?: boolean | string;
  trapFocus?: boolean;
  arrows?: "horizontal" | "vertical" | "both";
  restoreFocus?: boolean | (() => void);
  managerRef?: (manager: FocusManager) => void;
  children?: JSX.Element;
  testID?: string;
}

interface Stop {
  options: FocusItemOptions;
  node?: ViewRef;
}

interface FocusGroup {
  manager: FocusManager;
  add(stop: Stop): () => void;
  enter(stop: Stop): void;
  leave(stop: Stop): void;
  returnTarget(): () => void;
}

const Focus = context<FocusGroup | null>(null);

export function useFocusScope() {
  const scope = Focus();
  if (!scope) throw new Error("useFocusScope requires a FocusScope");
  return scope.manager;
}

/** Attach these props to the focusable native node, not its visual container. */
export function useFocusItem(options: FocusItemOptions = {}) {
  const scope = Focus();
  const stop: Stop = { options };
  if (scope) cleanup(scope.add(stop));
  return {
    ref(node: ViewRef) { stop.node = node; },
    onFocus() { scope?.enter(stop); },
    onBlur() { scope?.leave(stop); },
  };
}

// NSH base controls expose a ref but only native views emit focus events.
// Outside a scope return the control unchanged, preserving its layout.
export function useControlFocus(options: FocusItemOptions, disabled?: () => boolean) {
  const managed = Focus() && ("focusId" in options || "focusOrder" in options);
  const item = managed ? useFocusItem(disabled ? Object.create(options, { disabled: { get: disabled } }) : options) : null;
  return {
    ref: item?.ref,
    wrap(content: JSX.Element) {
      if (!item) return content;
      return <View onFocusIn={item.onFocus} onFocusOut={item.onBlur}>{content}</View>;
    },
  };
}

export function FocusScope(source: FocusScopeProps) {
  const props = useComponentStyles("FocusScope", source);
  const pageActive = usePageActive();
  const restore = Focus()?.returnTarget();
  const stops = new Set<Stop>();
  const current = signal<Stop>();
  let previous: Stop | undefined;
  let restoreFrame: number | undefined;
  let hadFocus = false;

  function targets() {
    return Array.from(stops).filter(stop => stop.node && !stop.options.disabled)
      .sort((a, b) => (a.options.focusOrder ?? 0) - (b.options.focusOrder ?? 0));
  }
  function focus(stop?: Stop) {
    if (!pageActive() || !stop?.node || !stops.has(stop) || stop.options.disabled) return false;
    stop.node.focus();
    stop.node.reveal({ vertical: "nearest", animated: false });
    return true;
  }
  function step(direction: number) {
    const items = targets();
    const selected = current();
    const index = selected ? items.indexOf(selected) : -1;
    if (index < 0) return focus(direction > 0 ? items[0] : items[items.length - 1]);
    return focus(items[(index + direction + items.length) % items.length]);
  }
  const manager: FocusManager = {
    current: () => current()?.options.focusId,
    focus: id => focus(targets().find(stop => stop.options.focusId === id)),
    first: () => focus(targets()[0]),
    last: () => focus(targets().at(-1)),
    next: () => step(1),
    previous: () => step(-1),
    reveal: () => current()?.node?.reveal({ vertical: "nearest", animated: false }),
  };
  function leave(stop: Stop) {
    if (current() === stop) current.set(undefined);
  }
  const group: FocusGroup = {
    manager, leave,
    add(stop) {
      stops.add(stop);
      return () => {
        leave(stop);
        if (previous === stop) previous = undefined;
        stops.delete(stop);
      };
    },
    enter(stop) {
      hadFocus = true;
      previous = stop;
      current.set(stop);
    },
    returnTarget() {
      const target = previous;
      return () => {
        if (!target) return;
        // Removing the focused child also clears native focus. Let that
        // commit finish before restoring, unless the user already moved on.
        if (restoreFrame !== undefined) cancelAnimationFrame(restoreFrame);
        restoreFrame = requestAnimationFrame(() => {
          restoreFrame = undefined;
          if (!current()) focus(target);
        });
      };
    },
  };

  props.managerRef?.(manager);
  effect(() => {
    if (!pageActive() || !props.autoFocus) return;
    const id = props.autoFocus;
    const frame = requestAnimationFrame(() => {
      if (current()) return;
      if (typeof id === "string") manager.focus(id);
      else manager.first();
    });
    return () => cancelAnimationFrame(frame);
  });
  effect(() => {
    if (!pageActive() || !current()) return;
    if (props.trapFocus) {
      cleanup(keymap.bind({ tab: manager.next, "shift+tab": manager.previous }, { when: "always" }));
    }
    if (props.arrows && props.arrows !== "vertical") {
      cleanup(keymap.bind({ left: manager.previous, right: manager.next }, { when: "notEditing" }));
    }
    if (props.arrows && props.arrows !== "horizontal") {
      cleanup(keymap.bind({ up: manager.previous, down: manager.next }, { when: "notEditing" }));
    }
  });
  cleanup(() => {
    if (restoreFrame !== undefined) cancelAnimationFrame(restoreFrame);
    const requested = props.restoreFocus;
    if (!hadFocus || !requested || !untracked(pageActive)) return;
    if (typeof requested === "function") requested();
    else restore?.();
  });
  return (
    <Focus.Provider value={group}>
      <View class={tw(props)} testID={props.testID}>{props.children}</View>
    </Focus.Provider>
  );
}

export function useKeyboard() {
  return {
    height: () => keyboardFrame().height,
    visible: () => keyboardFrame().height > 0,
    duration: () => keyboardFrame().duration,
    dismiss: () => Keyboard.dismiss(),
  };
}

export interface KeyboardAvoidingViewProps extends TailwindProps {
  /** Space the surrounding layout already reserves below this region. */
  bottomOffset?: number;
  enabled?: boolean;
  children?: JSX.Element;
  testID?: string;
}

export function KeyboardAvoidingView(source: KeyboardAvoidingViewProps) {
  const props = useComponentStyles("KeyboardAvoidingView", source);
  const keyboard = useKeyboard();
  const scope = Focus();
  const inset = () => props.enabled === false ? 0 : Math.max(0, keyboard.height() - Math.max(0, props.bottomOffset ?? 0));
  effect(() => {
    if (!inset() || !scope) return;
    const frame = requestAnimationFrame(scope.manager.reveal);
    return () => cancelAnimationFrame(frame);
  });
  return (
    <View testID={props.testID} class={tw(props)} style={{ flexShrink: 1, paddingBottom: inset() }}>
      {props.children}
    </View>
  );
}
