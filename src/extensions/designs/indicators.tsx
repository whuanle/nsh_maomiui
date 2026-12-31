import {
  Canvas, createAnimatedValue, effect, lifecycle, Text, token, View,
  type AnimatedValue, type CanvasRenderingContext2D,
} from "nsh";
import { defineStyledComponent, useI18n, usePageActive, useTheme, type TailwindProps } from "maomi-ui";
import { useDesign, type LoaderVariant } from "./design";

const tau = Math.PI * 2;

interface IndicatorProps extends TailwindProps {
  color?: string;
  size?: number;
  label?: string;
  testID?: string;
}

interface LoopProps extends IndicatorProps {
  active?: boolean;
  speed?: number;
}

export interface LoaderProps extends LoopProps {
  variant?: LoaderVariant;
}

function size(value: number | undefined, fallback: number) {
  return value !== undefined && Number.isFinite(value) ? Math.max(8, value) : fallback;
}

function useInk(props: IndicatorProps) {
  const theme = useTheme();
  const design = useDesign();
  return () => theme.appearance === "highContrast" ? token("foreground") : props.color ?? design().accent ?? token("primary");
}

/** One native timeline per mounted indicator, no JS frame loop. */
function usePhase(props: LoopProps, duration: number) {
  const page = usePageActive();
  const theme = useTheme();
  const phase = createAnimatedValue(0);
  effect(() => {
    const speed = props.speed ?? 1;
    if (props.active === false || !page() || theme.motion === "reduced" || lifecycle() === "background"
        || !Number.isFinite(speed) || speed <= 0) {
      phase.set(0);
      return;
    }
    void phase.keyframes([0, 1], { duration: duration / Math.min(4, Math.max(0.1, speed)),
      iterations: "infinite", easing: "linear" });
    return () => phase.set(0);
  });
  return phase;
}

// Draw in a 48-point coordinate system. Animated numbers stay on the host.
function drawLoader(cx: CanvasRenderingContext2D, phase: AnimatedValue, variant: LoaderVariant) {
  cx.lineCap = "round";
  cx.lineJoin = "round";
  cx.lineWidth = 3;
  const turn = phase.mul(tau);
  switch (variant) {
    case "arcs":
      cx.rotate(turn);
      cx.beginPath();
      cx.arc(0, 0, 20, 0, 0.62 * Math.PI);
      cx.stroke();
      cx.beginPath();
      cx.arc(0, 0, 13, Math.PI, 1.84 * Math.PI);
      cx.stroke();
      return;
    case "orbit":
      cx.rotate(turn);
      for (let i = 0; i < 3; i++) {
        const r = 6 + i * 7;
        cx.beginPath();
        cx.lineWidth = 1;
        cx.arc(0, 0, r, 0, tau);
        cx.globalAlpha = 0.2;
        cx.stroke();
        cx.globalAlpha = 1;
        cx.rotate(i === 1 ? turn.mul(-2).add(2) : turn.add(1));
        cx.beginPath();
        cx.arc(r, 0, 3.6 - i * 0.55, 0, tau);
        cx.fill();
      }
      return;
    case "morph":
      cx.rotate(turn);
      cx.beginPath();
      cx.roundRect(-15, -15, 30, 30, phase.interpolate({ inputRange: [0, 0.5, 1], outputRange: [3, 15, 3] }));
      cx.fill();
      return;
    case "hourglass":
      cx.rotate(phase.interpolate({ inputRange: [0, 0.7, 1], outputRange: [0, 0, Math.PI] }));
      cx.lineWidth = 2;
      cx.beginPath();
      cx.moveTo(-13, -19); cx.lineTo(13, -19); cx.lineTo(-13, 19); cx.lineTo(13, 19);
      cx.closePath(); cx.stroke();
      for (const side of [-1, 1]) {
        cx.save();
        cx.translate(0, side * 16);
        const amount = phase.interpolate({ inputRange: [0, 0.7, 1], outputRange: side < 0 ? [1, 0, 0] : [0, 1, 1] });
        cx.scale(amount, amount);
        cx.beginPath();
        cx.moveTo(-8, 0); cx.lineTo(8, 0); cx.lineTo(0, -side * 12); cx.fill();
        cx.restore();
      }
      return;
    case "infinity":
      cx.beginPath();
      for (let i = 0; i <= 64; i++) {
        const t = tau * i / 64;
        cx.lineTo(20 * Math.sin(t), 10 * Math.sin(2 * t));
      }
      cx.globalAlpha = 0.23; cx.stroke();
      cx.globalAlpha = 1;
      cx.setLineDash([28, 94]);
      cx.lineDashOffset = phase.mul(-122);
      cx.stroke();
      return;
    case "cube": {
      const ticks = Array.from({ length: 25 }, (_, i) => i / 24);
      const corners = Array.from({ length: 4 }, (_, i) => {
        const wave = (offset: number, scale: number) => phase.interpolate({
          inputRange: ticks,
          outputRange: ticks.map(t => scale * Math.sin(tau * (t + i / 4 + 0.125) + offset)),
        });
        return { x: wave(0, 19), y: wave(Math.PI / 2, 7) };
      });
      cx.lineWidth = 1.8;
      cx.beginPath();
      for (const [index, point] of corners.entries()) {
        const next = corners[(index + 1) % 4];
        cx.moveTo(point.x, point.y.add(-12));
        cx.lineTo(point.x, point.y.add(12));
        for (const y of [-12, 12]) {
          cx.moveTo(point.x, point.y.add(y));
          cx.lineTo(next.x, next.y.add(y));
        }
      }
      cx.stroke();
    }
  }
}

export const Loader = /* @__PURE__ */ defineStyledComponent<LoaderProps>("designs.Loader", [], props => {
  const phase = usePhase(props, 1500);
  const design = useDesign();
  const i18n = useI18n();
  const ink = useInk(props);
  const dimension = () => size(props.size, 40);
  return (
    <Canvas class={props.class} classList={props.classList} testID={props.testID} role="progressbar"
      accessibilityLabel={props.label ?? (i18n.locale().startsWith("zh") ? "加载中" : "Loading")}
      style={{ width: dimension(), height: dimension() }} draw={(cx, { width, height }) => {
        cx.translate(width / 2, height / 2);
        cx.scale(width / 48, height / 48);
        cx.fillStyle = cx.strokeStyle = ink();
        drawLoader(cx, phase, props.variant ?? design().loader ?? "arcs");
      }} />
  );
});

export interface ProgressRingProps extends IndicatorProps {
  /** Percentage in 0..100. */
  value: number;
  segments?: number;
  showPercent?: boolean;
}

export const ProgressRing = /* @__PURE__ */ defineStyledComponent<ProgressRingProps>("designs.ProgressRing", [], props => {
  const ink = useInk(props);
  const design = useDesign();
  const dimension = () => size(props.size, 56);
  const percent = () => Number.isFinite(props.value) ? Math.min(100, Math.max(0, props.value)) : 0;
  return (
    <View class={props.class} classList={props.classList} testID={props.testID} role="progressbar"
      accessibilityLabel={props.label} accessibilityValue={{ min: 0, max: 100, now: percent() }}
      style={{ width: dimension(), height: dimension(), justifyContent: "center", alignItems: "center" }}>
      <Canvas accessibilityElementsHidden style={{ width: "100%", height: "100%", position: "absolute" }}
        draw={(cx, { width, height }) => {
          const segments = props.segments ?? design().segments ?? 1;
          const count = Number.isFinite(segments) ? Math.max(1, Math.min(120, Math.floor(segments))) : 1;
          cx.translate(width / 2, height / 2);
          cx.rotate(-Math.PI / 2);
          cx.lineWidth = width * 0.09;
          cx.lineCap = count === 1 ? "round" : "butt";
          cx.strokeStyle = ink();
          for (const filled of [false, true]) {
            cx.globalAlpha = filled ? 1 : 0.17;
            cx.beginPath();
            const limit = filled ? count * percent() / 100 : count;
            for (let i = 0; i < limit; i++) {
              const a = tau * i / count;
              const b = a + tau * (count === 1 ? 1 : 0.8) * Math.min(1, limit - i) / count;
              const r = 0.44 * Math.min(width, height);
              cx.moveTo(r * Math.cos(a), r * Math.sin(a));
              cx.arc(0, 0, r, a, b);
            }
            cx.stroke();
          }
        }} />
      <If when={props.showPercent !== false}>
        <Text accessibilityElementsHidden style={{ color: ink(), fontWeight: "600", fontSize: dimension() * 0.21 }}>
          {Math.round(percent()) + "%"}
        </Text>
      </If>
    </View>
  );
});

export type TypingIndicatorProps = LoopProps;
export const TypingIndicator = /* @__PURE__ */ defineStyledComponent<TypingIndicatorProps>("designs.TypingIndicator", [], props => {
  const i18n = useI18n();
  const ink = useInk(props);
  const phase = usePhase(props, 1100);
  const height = () => size(props.size, 18);
  return (
    <Canvas class={props.class} classList={props.classList} testID={props.testID} role="status"
      accessibilityLabel={props.label ?? (i18n.locale().startsWith("zh") ? "正在输入" : "Typing")}
      style={{ width: height() * 2, height: height() }} draw={(cx, { height: h }) => {
        cx.fillStyle = ink();
        for (let i = 0; i < 3; i++) {
          const t = i * 0.16 + 0.04;
          const y = phase.interpolate({ inputRange: [0, t, t + 0.2, t + 0.4, 1], outputRange: [0, 0, -0.31 * h, 0, 0] });
          cx.beginPath();
          cx.arc((i + 0.5) * h * 2 / 3, y.add(h * 0.64), h * 0.17, 0, tau);
          cx.fill();
        }
      }} />
  );
});
