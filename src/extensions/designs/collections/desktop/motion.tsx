import { createAnimatedValue, effect, token, untracked, type JSX } from "nsh";
import { Button } from "nsh/base";
import { Svg } from "maomi-ui";
import { useDesktopMotionActive } from "./actions";

/** Business state stays with the caller. The controls own only their animation and focus. */
export interface MotionControl<T> {
  value: T;
  onChange: (value: T) => void;
  label?: string;
  testID?: string;
}

export const centered = { alignItems: "center", justifyContent: "center" } as const;
export const row = { flexDirection: "row", alignItems: "center" } as const;
export const ink = () => token("foreground");
export const dim = () => token("muted-foreground");
export const tile = () => token("secondary");
export const caption = () => ({ fontSize: 11, lineHeight: 16, color: dim(), fontWeight: "500" } as const);
export const title = () => ({ fontSize: 12, color: ink(), fontWeight: "600" } as const);
export const percent = (n: number) => Number.isFinite(n) ? Math.max(0, Math.min(n, 100)) : 0;
export const part = (id: string | undefined, key: string | number) => id ? id + "-" + key : undefined;

// Native channels may be interrupted by a new target, without resetting to the old one first.
export function useTween(read: () => number, duration = 280, from?: number) {
  const active = useDesktopMotionActive();
  const level = createAnimatedValue(from ?? untracked(read));
  effect(() => {
    const next = read();
    if (!active()) level.set(next);
    else void level.timing(next, { duration, easing: "easeOut" });
  });
  return level;
}

export function usePulse(read: () => unknown, duration = 420, appear = false) {
  const active = useDesktopMotionActive();
  const phase = createAnimatedValue(1);
  let before = appear ? Symbol() : untracked(read);
  effect(() => {
    const value = read();
    const changed = value !== before;
    before = value;
    if (!active() || !changed) { phase.set(1); return; }
    phase.set(0);
    void phase.timing(1, { duration, easing: "easeOut" });
  });
  return phase;
}

export function useLoop(enabled: () => boolean, duration: number, rest = 0) {
  const active = useDesktopMotionActive();
  const phase = createAnimatedValue(rest);
  effect(() => {
    if (!enabled() || !active()) { phase.set(rest); return; }
    void phase.keyframes([0, 1], { duration, iterations: "infinite", easing: "linear" });
    return () => phase.set(rest);
  });
  return phase;
}

const shapes = {
  heart: "M20.84 4.6A5.5 5.5 0 0 0 13 4.6L12 5.7 10.95 4.6a5.55 5.55 0 0 0-7.8 7.9L12 21l8.84-8.5a5.6 5.6 0 0 0 0-7.9Z",
  star: "M12 2 15 8.6 22.3 9.5 17 14.5 18.4 21.7 12 18.1 5.6 21.7 7 14.5 1.7 9.5 9 8.6Z",
  bookmark: "M5 4a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v18l-7-5-7 5Z",
  bag: "M4.2 8h15.6l1 11.8a1.6 1.6 0 0 1-1.6 1.7H4.8a1.6 1.6 0 0 1-1.6-1.7ZM8.5 10V6a3.5 3.5 0 0 1 7 0v4",
  check: "M4 12l5 5L20 6", plus: "M5 12h14M12 5v14", minus: "M5 12h14",
  down: "M5 9l7 7 7-7", left: "M15 5l-7 7 7 7", right: "M9 5l7 7-7 7",
  eye: "M2 12Q12-3 22 12 12 27 2 12ZM15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0",
  hidden: "M3 3l18 18M9.5 5.5Q16 3.5 22 12q-1.3 2.3-3 3.7M6 6.5Q3.7 8.6 2 12q6 9.8 14 6M10 10a3 3 0 0 0 4 4",
  copy: "M8 10a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-9a2 2 0 0 1-2-2ZM15 5V3H4a1 1 0 0 0-1 1v11h2",
  cloud: "M7 19H6a5 5 0 0 1-.65-9.96A6.7 6.7 0 0 1 18 8.5a5.3 5.3 0 0 1 .3 10.5H17M12 21V10m-3 3 3-3 3 3",
  mic: "M9 5a3 3 0 0 1 6 0v7a3 3 0 0 1-6 0ZM5.5 10v2a6.5 6.5 0 0 0 13 0v-2M12 19v3",
  bell: "M4 17h16c-2-2-2-5-2-8a6 6 0 0 0-12 0c0 3 0 6-2 8ZM10 20q2 3 4 0",
  file: "M5 2h9l5 5v15H5ZM14 2v6h5M9 12h6M9 16h5",
  trash: "M4 7h16l-1.6 14H5.6ZM2 4h20M9 4V2h6v2M10 10v8m4-8v8",
  undo: "M4 10h11a6 6 0 0 1 0 12H9M4 10l6-6M4 10l6 6",
  bolt: "M14 1 4 14h7l-1 9 10-13h-7Z",
  sun: "M17 12a5 5 0 1 1-10 0 5 5 0 0 1 10 0M12 1v2m0 18v2M1 12h2m18 0h2M4 4l1.7 1.7M18.3 18.3 20 20M4 20l1.7-1.7M18.3 5.7 20 4",
  moon: "M21 14A9.6 9.6 0 0 1 10 3a9.5 9.5 0 1 0 11 11Z",
  play: "M6 3 21 12 6 21Z", pause: "M6 4h4v16H6ZM14 4h4v16h-4Z",
  search: "M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0ZM15.5 15.5 21 21",
  download: "M12 3v13m-5-5 5 5 5-5M4 17v4h16v-4",
  sound: "M3 9h4l5-5v16l-5-5H3ZM16 8q4 4 0 8M19 5q6 7 0 14",
  mute: "M3 9h4l5-5v16l-5-5H3ZM16 10l5 5m-5 0 5-5",
  close: "M6 6l12 12m0-12L6 18",
};

export type GlyphName = keyof typeof shapes;

export function Glyph(props: { name: GlyphName; size?: number; color?: string; fill?: boolean }) {
  const color = () => props.color ?? ink();
  return <Svg alt="" fadeDuration={0} style={{ width: props.size ?? 18, height: props.size ?? 18 }}
    xml={'<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24"><path stroke="' +
      color() + '" fill="' + (props.fill ? color() : "none") +
      '" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" d="' + shapes[props.name] + '"/></svg>'} />;
}

export function Hit(props: {
  label: string; run: () => void; testID?: string; disabled?: boolean; selected?: boolean;
  children: JSX.Element; size?: number; filled?: boolean;
}) {
  return <Button class="focus-visible:outline-2! focus-visible:outline-ring!" accessibilityLabel={props.label}
    testID={props.testID} onPress={props.run} disabled={props.disabled} selected={props.selected}
    style={{ ...centered, borderRadius: props.size ? props.size / 2 : 8, width: props.size, height: props.size,
      backgroundColor: props.filled ? tile() : "transparent", cursor: "pointer" }}
    hoverStyle={{ opacity: 0.85 }} activeStyle={{ opacity: 0.6 }} disabledStyle={{ opacity: 0.3 }}>
    {props.children}
  </Button>;
}
