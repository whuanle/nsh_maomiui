import {
  Animated, computed, createAnimatedValue, effect, signal, split, untracked, View,
  type Easing, type MotionSpring, type ViewProps,
} from "nsh";
import { defineStyledComponent, motionTokens, useI18n, useTheme } from "maomi-ui";
import { motionKeys, nonnegative } from "./shared";

/** The hidden endpoint. Translations are in points, rotations in degrees. */
export interface MotionPose {
  translateX?: number;
  translateY?: number;
  rotate?: number;
  rotateX?: number;
  rotateY?: number;
  scale?: number;
}

const poses = {
  fade: {},
  rise: { translateY: 12 },
  drop: { translateY: -24 },
  slide: { translateX: 24 },
  push: { translateX: 96 },
  lift: { translateY: 72 },
  zoom: { scale: 0.96 },
  pop: { scale: 0.65 },
  shrink: { scale: 1.24 },
  tilt: { translateX: 32, rotate: 12, scale: 0.88 },
  fly: { translateX: 116, translateY: 84, rotate: 14, scale: 0.76 },
  flipX: { rotateX: -80 },
  flipY: { rotateY: 80 },
  spin: { rotate: 120, scale: 0.45 },
} satisfies Record<string, MotionPose>;

export type MotionPreset = keyof typeof poses | "none";

export interface MotionOptions {
  /** Play an entrance when initially visible. Defaults to true. */
  appear?: boolean;
  preset?: MotionPreset | MotionPose;
  /** Defaults to the entrance pose. */
  exitPreset?: MotionPreset | MotionPose;
  /** Mirror horizontal travel and rotation relative to the reading direction. */
  reverse?: boolean;
  duration?: number;
  exitDuration?: number;
  delay?: number;
  easing?: Easing;
  spring?: boolean | MotionSpring;
}

export interface MotionViewProps extends ViewProps, MotionOptions {
  /** Keep MotionView mounted and change visible to animate removal. */
  visible?: boolean;
  /** Animate the resting scale without removing the child or changing layout. */
  scale?: number;
  /** Fires after a completed exit, never for an interrupted one. */
  onExited?: () => void;
}

function endpoint(preset: MotionOptions["preset"], sign: number, scale: number) {
  const pose: MotionPose = typeof preset === "object" ? preset : preset === "none" ? {} : poses[preset ?? "fade"];
  return {
    opacity: preset === "none" ? 1 : 0,
    translateX: sign * (pose.translateX ?? 0),
    translateY: pose.translateY ?? 0,
    rotate: sign * (pose.rotate ?? 0),
    rotateX: pose.rotateX ?? 0,
    rotateY: sign * (pose.rotateY ?? 0),
    scale: scale * nonnegative(pose.scale, 1),
  };
}

export const MotionView = /* @__PURE__ */ defineStyledComponent<MotionViewProps>("designs.MotionView", [], props => {
  const [options, native] = split(props, [
    ...motionKeys, "visible", "scale", "onExited", "style", "accessibilityElementsHidden", "children",
  ] as const);
  const theme = useTheme();
  const i18n = useI18n();
  const visible = computed(() => options.visible !== false);
  const mounted = signal(false);
  const delayed = signal(false);
  const values = {
    opacity: createAnimatedValue(1),
    translateX: createAnimatedValue(0), translateY: createAnimatedValue(0),
    rotate: createAnimatedValue(0), rotateX: createAnimatedValue(0), rotateY: createAnimatedValue(0),
    scale: createAnimatedValue(1),
  };
  const channels = Object.keys(values) as (keyof typeof values)[];
  const opacity = values.opacity.interpolate({ inputRange: [0, 1], outputRange: [0, 1] });
  const transform = [
    { perspective: 900 }, { translateX: values.translateX }, { translateY: values.translateY },
    { rotate: values.rotate }, { rotateX: values.rotateX }, { rotateY: values.rotateY }, { scale: values.scale },
  ];
  let initial = true;
  let settled = endpoint("none", 1, 1);
  const moving = new Set<keyof typeof values>();

  effect(() => {
    const show = visible();
    const reduced = theme.motion === "reduced";
    const scale = show ? nonnegative(options.scale, 1) : untracked(() => nonnegative(options.scale, 1));
    // Sample settings at a transition boundary. Reordering a group or changing
    // its next preset must not restart a delay or replay an entrance.
    return untracked(() => {
      const fresh = !mounted();
      const skipFirst = initial && options.appear === false;
      initial = false;
      if (!show && fresh) return;
      const preset = (!show ? options.exitPreset : undefined) ?? options.preset ?? theme.transitions.preset ?? "fade";
      const sign = (i18n.direction() === "rtl") !== !!options.reverse ? -1 : 1;
      const duration = (!show ? options.exitDuration : undefined) ?? options.duration
        ?? (show ? theme.transitions.enter ?? motionTokens.enter : theme.transitions.exit ?? motionTokens.exit);
      const instant = reduced || skipFirst || preset === "none" || !nonnegative(duration);
      const target = endpoint(show ? "none" : preset, sign, scale);
      const set = (pose: typeof target) => {
        for (const key of channels) values[key].set(pose[key]);
        moving.clear();
        settled = pose;
      };
      const finish = () => {
        moving.clear();
        settled = target;
        delayed.set(false);
        if (!show) {
          mounted.set(false);
          options.onExited?.();
        }
      };
      if (instant) {
        set(target);
        if (show) mounted.set(true);
        finish();
        return;
      }
      if (fresh) {
        set(endpoint(preset, sign, scale));
        mounted.set(true);
      }
      // An interrupted channel must return to rest even if the new pose
      // doesn't mention it, e.g. reversing a fly-in with a fade-out.
      for (const key of channels) if (settled[key] !== target[key]) moving.add(key);
      if (!moving.size) return finish();
      const spring = options.spring === true ? motionTokens.spring : options.spring;
      const easing = options.easing ?? (show ? "easeOut" : "easeIn");
      const play = Animated.parallel([...moving].map(key => spring
        ? Animated.spring(values[key], { ...spring, toValue: target[key] })
        : Animated.timing(values[key], { duration, easing, toValue: target[key] })));
      const delay = nonnegative(options.delay);
      delayed.set(show && fresh && delay > 0);
      const animation = delay ? Animated.sequence([Animated.delay(delay), play]) : play;
      let active = true;
      void animation.start().then(({ finished }) => {
        if (active && finished) finish();
      });
      return () => {
        active = false;
        animation.stop();
      };
    });
  });
  const hidden = () => !visible() || delayed();
  return (
    <If when={mounted()}>
      <View {...native} accessibilityElementsHidden={hidden() || options.accessibilityElementsHidden}
        style={[options.style, { opacity, transform }, hidden() && { pointerEvents: "none" }]}>
        {options.children}
      </View>
    </If>
  );
});
