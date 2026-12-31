import {
  computed, createAnimatedValue, effect, LayoutAnimation, signal, split, untracked, View,
  type LayoutAnimationConfig, type MotionSpring, type ViewProps, type ViewStyle,
} from "nsh";
import { useComponentStyles } from "./component-styles";
import { useI18n } from "./i18n";
import { useTheme } from "./theme";

export const motionTokens = {
  color: 100,
  control: 120,
  enter: 180,
  exit: 140,
  layout: 220,
  spring: { stiffness: 620, damping: 40 },
} as const;

export type MotionPreset = "fade" | "rise" | "slide" | "zoom" | "none";

export interface MotionViewProps extends ViewProps {
  /** Keep MotionView mounted and change visible to animate removal. */
  visible?: boolean;
  /** Play an entrance when initially visible. Defaults to true. */
  appear?: boolean;
  preset?: MotionPreset;
  /** Reverse the slide relative to the current reading direction. */
  reverse?: boolean;
  duration?: number;
  spring?: boolean | MotionSpring;
}

export function MotionView(source: MotionViewProps) {
  const props = useComponentStyles("MotionView", source);
  const [options, native] = split(props, [
    "visible", "appear", "preset", "reverse", "duration", "spring", "style", "accessibilityElementsHidden", "children",
  ] as const);
  const theme = useTheme();
  const i18n = useI18n();
  const visible = computed(() => options.visible !== false);
  const preset = () => options.preset ?? theme.transitions.preset;
  const duration = () => options.duration ?? (visible()
    ? theme.transitions.enter ?? motionTokens.enter : theme.transitions.exit ?? motionTokens.exit);
  const immediate = computed(() => theme.motion === "reduced" || preset() === "none"
    || !Number.isFinite(duration()) || duration() <= 0);
  const mounted = signal(untracked(visible));
  const progress = createAnimatedValue(untracked(() => visible() && (immediate() || options.appear === false) ? 1 : 0));
  const from = (start: number, end = 0) => progress.interpolate({
    inputRange: [0, 1], outputRange: [start, end], extrapolate: "extend",
  });
  const transform = computed<ViewStyle["transform"]>(() => {
    switch (preset()) {
      case "slide": {
        const forward = i18n.direction() === "rtl" ? -24 : 24;
        return [{ translateX: from(options.reverse ? -forward : forward) }];
      }
      case "rise": return [{ translateY: from(12) }];
      case "zoom": return [{ scale: from(0.96, 1) }];
      default: return undefined;
    }
  });
  const opacity = progress.interpolate({ inputRange: [0, 1], outputRange: [0, 1] });
  let initial = true;
  effect(() => {
    const show = visible();
    const target = show ? 1 : 0;
    const skip = immediate() || (initial && (!show || options.appear === false));
    initial = false;
    if (skip) {
      progress.set(target);
      mounted.set(show);
      return;
    }
    if (show) mounted.set(true);
    else if (!untracked(mounted)) return;
    const animation = options.spring
      ? progress.spring(target, options.spring === true ? motionTokens.spring : options.spring)
      : progress.timing(target, {
          duration: duration(),
          easing: theme.transitions.easing ?? (show ? "easeOut" : "easeIn"),
        });
    // A reversal reuses the native value. Only the current exit can remove the subtree.
    let active = true;
    void animation.then(({ finished }) => {
      if (active && finished && !show) mounted.set(false);
    });
    return () => { active = false; };
  });
  return (
    <If when={mounted()}>
      <View {...native} accessibilityElementsHidden={!visible() || options.accessibilityElementsHidden}
        style={[options.style, { opacity, transform: transform() }, !visible() && { pointerEvents: "none" }]}>
        {options.children}
      </View>
    </If>
  );
}

/** Schedule a native layout animation for the commit containing the synchronous edit. */
export function useLayoutMotion() {
  const theme = useTheme();
  return (edit: () => void, animation: "smooth" | "spring" | LayoutAnimationConfig = "smooth") => {
    if (theme.motion === "normal") {
      const config = typeof animation === "object" ? animation : {
        duration: motionTokens.layout,
        create: { type: "easeOut", property: "opacity" },
        update: animation === "spring" ? { type: "spring", ...motionTokens.spring } : { type: "easeInEaseOut" },
        delete: { type: "easeIn", property: "opacity" },
      } satisfies LayoutAnimationConfig;
      LayoutAnimation.configureNext(config);
    }
    edit();
  };
}
