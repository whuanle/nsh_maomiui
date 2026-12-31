import { effect, signal, split, untracked, View, type JSX, type ViewProps } from "nsh";
import { defineStyledComponent } from "maomi-ui";
import { MotionView, type MotionOptions } from "./view";
import { motionKeys, nonnegative } from "./shared";

function frame(props: ViewProps) {
  const [content, native] = split(props, ["children"] as const);
  return <View {...native}>{content.children}</View>;
}

const SwitchFrame = /* @__PURE__ */ defineStyledComponent<ViewProps>("designs.MotionSwitch", [], frame);
const GroupFrame = /* @__PURE__ */ defineStyledComponent<ViewProps>("designs.MotionGroup", [], frame);

type MotionKey = string | number;

export interface MotionSwitchProps<T extends MotionKey> extends Omit<ViewProps, "children">, MotionOptions {
  value: T;
  /** Wait for the old layer to exit before mounting the latest requested key. */
  mode?: "sync" | "out-in";
  /** Render from the supplied key so the outgoing layer keeps its content. */
  render: (value: T) => JSX.Element;
}

/** Keep only the current and previous child. The incoming layer determines layout. */
export function MotionSwitch<T extends MotionKey>(source: MotionSwitchProps<T>) {
  const [options, native] = split(source, [...motionKeys, "value", "mode", "render"] as const);
  const initial = untracked(() => options.value);
  const state = signal({ keys: [initial], active: initial, first: true });
  effect(() => {
    const next = options.value;
    const previous = untracked(state);
    if (previous.active === next) return;
    const last = previous.keys.at(-1)!;
    const keys = options.mode === "out-in" || next === last ? [last] : [last, next];
    state.set({ keys, active: next, first: false });
  });
  function remove(key: T) {
    const { active } = state();
    if (key !== active) state.set({ keys: [active], active, first: false });
  }
  return (
    <SwitchFrame {...native}>
      <Each of={state().keys} key={(value: T) => value}>{read => {
        const key = read();
        const active = () => state().active === key;
        return (
          <MotionView visible={active()} appear={!state().first || options.appear}
            preset={options.preset} exitPreset={options.exitPreset}
            reverse={active() ? options.reverse : !options.reverse}
            duration={options.duration} exitDuration={options.exitDuration} spring={options.spring}
            easing={options.easing} delay={options.delay} onExited={() => remove(key)}
            style={state().keys.length === 1 || active() ? { flexGrow: 1, flexShrink: 1 }
              : { position: "absolute", top: 0, left: 0, right: 0, bottom: 0 }}>
            {options.render(key)}
          </MotionView>
        );
      }}</Each>
    </SwitchFrame>
  );
}

export interface MotionGroupProps<T> extends Omit<ViewProps, "children">, MotionOptions {
  items: readonly T[];
  keyBy: (item: T) => MotionKey;
  render: (item: () => T, index: () => number) => JSX.Element;
  visible?: boolean;
  /** Interval in ms. The last item exits first. */
  stagger?: number;
  itemStyle?: ViewProps["style"];
}

interface GroupItem<T> {
  key: MotionKey;
  value: T;
  index: number;
  step: number;
  leaving: boolean;
  first: boolean;
}

/** Keyed children stay at their old positions until their exits finish. */
export function MotionGroup<T>(source: MotionGroupProps<T>) {
  const [options, native] = split(source, [
    ...motionKeys, "items", "keyBy", "render", "visible", "stagger", "itemStyle",
  ] as const);
  const rows = signal<GroupItem<T>[]>([]);
  let first = true;
  effect(() => {
    const items = options.visible === false ? [] : options.items;
    const previous = untracked(rows);
    const present = new Set(previous.filter(row => !row.leaving).map(row => row.key));
    const keys = new Set<MotionKey>();
    let entering = 0;
    const next = items.map((value, index) => {
      const key = options.keyBy(value);
      if (keys.has(key)) throw new Error("MotionGroup requires unique keys");
      keys.add(key);
      const step = present.has(key) ? 0 : entering++;
      return { key, value, index, step, leaving: false, first };
    });
    first = false;
    // Stagger only this batch. A single addition to a long list starts immediately.
    let exiting = previous.filter(row => !row.leaving && !keys.has(row.key)).length;
    const merged: GroupItem<T>[] = [];
    let cursor = 0;
    for (const row of previous) {
      if (!keys.has(row.key)) merged.push(row.leaving ? row : { ...row, step: --exiting, leaving: true });
      else if (cursor < next.length) merged.push(next[cursor++]);
    }
    rows.set(merged.concat(next.slice(cursor)));
  });
  function remove(key: MotionKey) {
    rows.set(rows().filter(row => row.key !== key || !row.leaving));
  }
  function delay(row: GroupItem<T>) {
    return nonnegative(options.delay) + row.step * nonnegative(options.stagger, 60);
  }
  return (
    <GroupFrame {...native}>
      <Each of={rows()} key={(row: GroupItem<T>) => row.key}>{row => (
        <MotionView visible={!row().leaving} appear={!row().first || options.appear}
          preset={options.preset} exitPreset={options.exitPreset} reverse={options.reverse}
          duration={options.duration} exitDuration={options.exitDuration} easing={options.easing}
          delay={delay(row())} spring={options.spring} style={options.itemStyle}
          onExited={() => remove(row().key)}>
          {options.render(() => row().value, () => row().index)}
        </MotionView>
      )}</Each>
    </GroupFrame>
  );
}
