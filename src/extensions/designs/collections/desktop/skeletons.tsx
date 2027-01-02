import { Canvas, type JSX } from "nsh";
import { useI18n, useTheme, type TailwindProps } from "maomi-ui";
import { dim, ink, useLoop } from "./motion";

export type SkeletonAnimation = "shimmer" | "pulse" | "wave";

export interface SkeletonScreenProps extends TailwindProps {
  /** While true (default), show the placeholder. Mount the real content when false. */
  loading?: boolean;
  children?: JSX.Element;
  /** Pause the animation without revealing the content. */
  active?: boolean;
  animation?: SkeletonAnimation;
  width?: number | `${number}%`;
  /** Override the height in points, e.g. to reserve the height of real content. */
  height?: number;
  label?: string;
  testID?: string;
}

export interface TableSkeletonProps extends SkeletonScreenProps {
  rows?: number;
  /** A count, or relative widths, e.g. [3, 2, 1]. */
  columns?: number | readonly number[];
  header?: boolean;
}
export interface ListSkeletonProps extends SkeletonScreenProps {
  rows?: number;
  avatar?: boolean;
}
export interface ContentSkeletonProps extends SkeletonScreenProps {
  lines?: number;
  cover?: boolean;
}
export interface GridSkeletonProps extends SkeletonScreenProps {
  rows?: number;
  columns?: number;
}

type Layout = {
  w: number;
  h: number;
  block: (x: number, y: number, width: number, height: number, strength?: number, radius?: number) => void;
  image: (x: number, y: number, width: number, height: number) => void;
  line: (x: number, y: number, width: number) => void;
};

function count(value: number | undefined, fallback: number, max = 24) {
  return Number.isFinite(value) ? Math.max(1, Math.min(max, Math.floor(value!))) : fallback;
}

// One native timeline and one clipped highlight for the entire layout. Resize and
// prop changes rebuild the drawing, but the animation never re-renders its rows.
function screen(props: SkeletonScreenProps, names: [string, string], height: () => number, draw: (layout: Layout) => void) {
  const i18n = useI18n();
  const theme = useTheme();
  const phase = useLoop(() => props.loading !== false && props.active !== false, 1820);
  const preferredHeight = () => Number.isFinite(props.height) ? Math.max(1, props.height!) : height();
  return <If when={props.loading !== false} else={props.children}>
    <Canvas class={props.class} classList={props.classList} testID={props.testID}
      role="progressbar" accessibilityState={{ busy: true }}
      accessibilityLabel={props.label ?? (i18n.locale().startsWith("zh") ? "正在加载" + names[0] : "Loading " + names[1])}
      style={{ width: props.width ?? "100%", height: preferredHeight(), overflow: "hidden" }}
      draw={(cx, { width: w, height: h }) => {
        if (w <= 0 || h <= 0) return;
        const mode = props.animation ?? "shimmer";
        const masks: number[][] = [];
        const tone = theme.appearance === "highContrast" ? ink() : dim();
        const pulse = phase.interpolate({ inputRange: [0, .24, .5, .76, 1], outputRange: [0, .42, 1, .42, 0] });
        function block(x: number, y: number, width: number, height: number, strength = .36, radius = height / 2) {
          if (width <= 0 || height <= 0) return;
          const r = Math.min(radius, width / 2, height / 2);
          if (mode === "shimmer") {
            masks.push([x, y, width, height, r]);
            cx.globalAlpha = strength;
          } else {
            const glow = mode === "pulse" ? pulse : phase.sub(y / h * .46).interpolate({
              inputRange: [0, .12, .23, .38, .54], outputRange: [0, .55, 1, .42, 0],
            });
            cx.globalAlpha = glow.mul(.36).add(strength);
          }
          cx.fillStyle = tone;
          cx.beginPath(); cx.roundRect(x, y, width, height, r); cx.fill();
        }
        function image(x: number, y: number, width: number, height: number) {
          block(x, y, width, height, .26, Math.min(10, height * .11));
          const side = Math.min(44, width * .48, height * .56);
          cx.save();
          cx.translate(x + width / 2, y + height / 2);
          cx.scale(side, side);
          cx.globalAlpha = .53;
          cx.beginPath(); cx.arc(-.23, -.2, .105, 0, Math.PI * 2); cx.fill();
          cx.beginPath();
          cx.moveTo(-.48, .31); cx.lineTo(-.16, -.04); cx.lineTo(-.03, .1);
          cx.lineTo(.18, -.18); cx.lineTo(.51, .31); cx.closePath(); cx.fill();
          cx.restore();
        }
        function line(x: number, y: number, width: number) {
          cx.globalAlpha = .19; cx.fillStyle = tone;
          cx.fillRect(x, y, width, 1);
        }
        draw({ w, h, block, image, line });
        if (!masks.length) return;
        cx.beginPath();
        for (const [x, y, width, height, r] of masks) cx.roundRect(x, y, width, height, r);
        cx.clip();
        const band = Math.min(270, w * .65);
        cx.translate(phase.mul(w + band + h * .2).sub(band), 0);
        const light = cx.createLinearGradient(0, 0, band, 0);
        light.addColorStop(0, "transparent");
        light.addColorStop(.5, ink());
        light.addColorStop(1, "transparent");
        cx.transform(1, 0, -.2, 1, 0, 0);
        cx.globalAlpha = theme.appearance === "light" ? .14 : .24;
        cx.fillStyle = light;
        cx.fillRect(0, 0, band, h);
      }} />
  </If>;
}

export function TableSkeleton(props: TableSkeletonProps) {
  const rows = () => count(props.rows, 5);
  const header = () => props.header === false ? 0 : 1;
  return screen(props, ["表格", "table"], () => (rows() + header()) * 42, ({ w, h, block, line }) => {
    const spec = props.columns;
    const weights = typeof spec === "object" && spec.length ?
      spec.slice(0, 12).map(n => Number.isFinite(n) && n > 0 ? n : 1) :
      Array<number>(count(typeof spec === "number" ? spec : undefined, 4, 12)).fill(1);
    const unit = w / weights.reduce((sum, n) => sum + n, 0);
    const step = h / (rows() + header());
    for (let i = 0; i < rows() + header(); i++) {
      const head = i < header();
      const y = (i + .5) * step;
      if (i) line(0, i * step, w);
      let x = 0;
      weights.forEach((weight, j) => {
        const cell = weight * unit;
        const pad = Math.min(10, cell * .09);
        const span = cell - pad * 2;
        const badge = !head && j > 0 && j === weights.length - 1;
        const thickness = Math.min(badge ? 19 : 11, step * (badge ? .49 : .26));
        const ratio = head ? .6 : badge ? .84 : [.78, .54, .91, .68][(i + j * 3) % 4];
        block(x + pad, y - thickness / 2, span * ratio, thickness, head ? .58 : badge ? .3 : .36);
        x += cell;
      });
    }
  });
}

export function ListSkeleton(props: ListSkeletonProps) {
  const rows = () => count(props.rows, 4);
  return screen(props, ["列表", "list"], () => rows() * 64, ({ w, h, block, line }) => {
    const step = h / rows();
    const d = Math.min(42, w * .18, step * .7);
    const start = props.avatar === false ? 0 : d * 1.34;
    const span = w - start;
    const b = Math.min(11, step * .18);
    for (let i = 0; i < rows(); i++) {
      const y = step * (i + .5);
      if (i) line(start, step * i, span);
      if (start) block(0, y - d / 2, d, d, .45);
      block(start, y - b * 1.42, span * [.32, .45, .26][i % 3], b, .52);
      block(w - span * .15, y - b * 1.3, span * .15, b * .8, .25);
      block(start, y + b * .4, span * [.76, .56, .88][i % 3], b * .8, .29);
    }
  });
}

export function CardSkeleton(props: ContentSkeletonProps) {
  const lines = () => count(props.lines, 2, 10);
  return screen(props, ["卡片", "card"], () => (props.cover === false ? 68 : 208) + lines() * 18,
    ({ w, h, block, image }) => {
      const cover = props.cover !== false;
      const unit = h / (lines() * 1.8 + 5.4 + (cover ? 10 : 0));
      if (cover) image(0, 0, w, unit * 10);
      const y = (cover ? 11.3 : 0) * unit;
      block(0, y, w * .58, unit * 1.28, .55);
      for (let i = 0; i < lines(); i++) {
        block(0, y + (2.3 + i * 1.8) * unit, w * (i === lines() - 1 ? .45 : .74), unit * .83, .31);
      }
      block(w * .8, h - unit * 3.8, w * .2, unit * 2.6, .45, unit * .75);
    });
}

export function ArticleSkeleton(props: ContentSkeletonProps) {
  const lines = () => count(props.lines, 5, 20);
  return screen(props, ["图文详情", "article"], () => (props.cover === false ? 82 : 235) + lines() * 22,
    ({ w, h, block, image }) => {
      const cover = props.cover !== false;
      const unit = h / (6.8 + (cover ? 12 : 0) + lines() * 2);
      block(0, 0, w * .78, unit * 1.68, .58);
      const avatar = Math.min(w * .1, 2.2 * unit);
      block(0, 2.8 * unit, avatar, avatar, .45);
      block(avatar * 1.42, 3.35 * unit, w * .23, unit, .4);
      block(avatar * 1.42 + w * .27, 3.35 * unit, w * .14, unit, .25);
      if (cover) image(0, unit * 6.25, w, unit * 10.5);
      const top = (cover ? 18 : 6) * unit;
      for (let i = 0; i < lines(); i++) {
        block(0, top + i * unit * 2, w * (i === lines() - 1 ? .59 : i % 2 ? .93 : 1), unit, .35);
      }
    });
}

export function ProfileSkeleton(props: SkeletonScreenProps) {
  return screen(props, ["个人资料", "profile"], () => 168, ({ w, h, block }) => {
    const d = Math.min(h * .36, w * .22);
    const start = d * 1.28;
    block(0, 0, d, d, .44);
    block(start, d * .14, (w - start) * .52, d * .26, .54);
    block(start, d * .63, (w - start) * .34, d * .18, .32);
    block(w * .78, d * .23, w * .22, d * .55, .37);
    const y = d + .1 * h;
    block(0, y, w, h * .07, .32);
    block(0, y + h * .14, w * .68, h * .07, .32);
    for (let i = 0; i < 3; i++) block(w * i * .345, h * .77, w * .31, h * .23, .24, h * .04);
  });
}

export function FormSkeleton(props: GridSkeletonProps) {
  const rows = () => count(props.rows, 3, 12);
  return screen(props, ["表单", "form"], () => rows() * 76 + 40, ({ w, h, block }) => {
    const cols = count(props.columns, w > 360 ? 2 : 1, 4);
    const step = h / (rows() + .56);
    const gap = Math.min(w / cols * .1, 18);
    const span = (w + gap) / cols - gap;
    for (let i = 0; i < rows(); i++) {
      for (let j = 0; j < cols; j++) {
        const x = (span + gap) * j;
        block(x, i * step, span * ((i + j) % 2 ? .28 : .42), step * .15, .52);
        block(x, (i + .27) * step, span, step * .49, .24, step * .1);
      }
    }
    block(w * .68, step * rows(), w * .32, step * .56, .53, step * .12);
  });
}

export function DashboardSkeleton(props: SkeletonScreenProps) {
  return screen(props, ["仪表盘", "dashboard"], () => 238, ({ w, h, block, line }) => {
    for (let i = 0; i < 3; i++) {
      const x = i * w * .35;
      block(x, 0, w * .15, h * .055, .28);
      block(x, h * .115, w * [.25, .19, .23][i], h * .115, .56, h * .03);
    }
    const bars = [.32, .48, .39, .73, .51, .66, .47, .86, .57, .79, 1, .86];
    const step = w / bars.length;
    for (const y of [.36, .68, .99]) line(0, h * y, w);
    bars.forEach((n, i) => block((i + .14) * step, h * (.99 - .62 * n), step * .72, h * .62 * n, .36, step * .12));
  });
}

export function ChatSkeleton(props: SkeletonScreenProps & { rows?: number }) {
  const rows = () => count(props.rows, 5);
  return screen(props, ["聊天记录", "messages"], () => rows() * 52, ({ w, h, block }) => {
    const step = h / rows();
    const d = Math.min(36, step * .69, w * .14);
    for (let i = 0; i < rows(); i++) {
      const right = i % 2 === 1;
      const y = (i + .5) * step;
      const span = w * [.52, .35, .61, .46][i % 4];
      block(right ? w - d : 0, y - d / 2, d, d, .5);
      block(right ? w - d * 1.4 - span : d * 1.4, y - d / 2, span, d, right ? .42 : .28, d * .34);
    }
  });
}

export function GallerySkeleton(props: GridSkeletonProps) {
  const rows = () => count(props.rows, 2, 12);
  return screen(props, ["图片墙", "gallery"], () => rows() * 116, ({ w, h, image }) => {
    const cols = count(props.columns, 3, 8);
    const gap = Math.min(12, w / cols * .09, h / rows() * .14);
    const width = (w + gap) / cols - gap;
    const height = (h + gap) / rows() - gap;
    for (let y = 0; y < rows(); y++) {
      for (let x = 0; x < cols; x++) image(x * (width + gap), y * (height + gap), width, height);
    }
  });
}
