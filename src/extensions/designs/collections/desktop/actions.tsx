import { Canvas, computed, createAnimatedValue, lifecycle, effect, signal, Text, token, View, type JSX } from "nsh";
import { Button, defineStyledComponent, Progress, type ButtonProps, type TailwindProps, typography, useI18n, usePageActive, useTheme, useWindowInfo } from "maomi-ui";
import type { TransferStatus } from "./transfer";

export type AsyncActionStatus = "idle" | "running" | "completed" | "failed" | "cancelled";
export interface AsyncActionButtonProps extends Pick<ButtonProps, "class" | "classList" | "labelClass" | "label" |
  "iconStart" | "disabled" | "size" | "color" | "variant" | "onPress" | "accessibilityLabel" | "testID"> {
  status: AsyncActionStatus;
  labels?: Partial<Record<AsyncActionStatus, string>>;
  /** Delay only the visual indicator. Input locks immediately. */
  delay?: number;
  minWidth?: number;
}

export const AsyncActionButton = /* @__PURE__ */ defineStyledComponent<AsyncActionButtonProps>(
  "designs.desktop.AsyncActionButton", ["labelClass"], props => {
    const i18n = useI18n();
    const busy = () => props.status === "running";
    const visible = signal(false);
    effect(() => {
      visible.set(false);
      if (!busy()) return;
      const id = setTimeout(() => visible.set(true), Math.max(0, props.delay ?? 160));
      return () => clearTimeout(id);
    });
    const label = () => {
      if (busy() && !visible()) return props.label;
      const zh = i18n.locale().startsWith("zh");
      return props.labels?.[props.status] ?? {
        idle: props.label, running: zh ? "处理中" : "Working", failed: zh ? "重试" : "Retry",
        completed: zh ? "已完成" : "Done", cancelled: zh ? "重新开始" : "Restart",
      }[props.status];
    };
    return (
      <View style={{ minWidth: props.minWidth ?? 98 }}>
        <Button class={props.class} classList={props.classList} labelClass={props.labelClass}
          accessibilityLabel={props.accessibilityLabel ?? label()} label={label()} iconStart={props.iconStart}
          disabled={props.disabled || busy()} loading={busy() && visible()} size={props.size}
          variant={props.variant} testID={props.testID} color={props.color}
          onPress={() => { if (!props.disabled && !busy()) props.onPress?.(); }} />
      </View>
    );
  });

export interface TransferItemProps extends TailwindProps {
  name: string;
  status: TransferStatus;
  completed: number;
  total?: number;
  bytesPerSecond?: number;
  error?: string;
  icon?: JSX.Element;
  actions?: JSX.Element;
  testID?: string;
  labels?: Partial<Record<TransferStatus | "pause" | "resume" | "cancel" | "retry", string>>;
  onPause?: () => void;
  onResume?: () => void;
  onRetry?: () => void;
  onCancel?: () => void;
}

function size(n: number) {
  return n >= 1048576 ? (n / 1048576).toFixed(1) + " MiB" : n >= 1024 ? (n / 1024).toFixed(1) + " KiB" : n + " B";
}

export const TransferItem = /* @__PURE__ */ defineStyledComponent<TransferItemProps>(
  "designs.desktop.TransferItem", [], props => {
    const i18n = useI18n();
    const labels = {
      queued: ["排队中", "Queued"], running: ["传输中", "Transferring"], paused: ["已暂停", "Paused"],
      cancelling: ["正在取消", "Cancelling"], cancelled: ["已取消", "Cancelled"], completed: ["已完成", "Completed"],
      failed: ["传输失败", "Failed"], cancel: ["取消", "Cancel"], retry: ["重试", "Retry"],
      pause: ["暂停", "Pause"], resume: ["继续", "Resume"],
    };
    const copy = (key: keyof typeof labels) => props.labels?.[key] ?? labels[key][i18n.locale().startsWith("zh") ? 0 : 1];
    const id = (part: string) => props.testID ? props.testID + "-" + part : undefined;
    const running = () => props.status === "running";
    const speed = () => running() ? props.bytesPerSecond ?? 0 : 0;
    const detail = () => {
      const rate = speed();
      const remain = props.total === undefined || !(rate > 0) ? "" :
        " · " + Math.ceil(Math.max(0, props.total - props.completed) / rate) + " s";
      return size(props.completed) + (props.total === undefined ? "" : " / " + size(props.total))
        + (rate > 0 ? " · " + size(Math.round(rate)) + "/s" : "") + remain;
    };
    function action(key: "pause" | "resume" | "retry" | "cancel", run: () => void) {
      return <Button testID={id(key)} size="small" appearance="secondary" label={copy(key)}
        accessibilityLabel={copy(key) + " " + props.name} onPress={run} />;
    }
    return (
      <View testID={props.testID} class={props.class} classList={props.classList} style={{ gap: 8, flexGrow: 1 }}>
        <View style={{ flexDirection: "row", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
          {props.icon}
          <View style={{ flexGrow: 1, flexBasis: 190, gap: 3 }}>
            <Text style={{ ...typography.body, numberOfLines: 1, fontWeight: "600", color: token("foreground") }}>{props.name}</Text>
            <Text style={{ ...typography.caption, color: token("muted-foreground") }}>{detail()}</Text>
          </View>
          <Text testID={id("status")} style={{ ...typography.body, color: token(props.status === "failed" ? "destructive" : "foreground") }}>
            {copy(props.status)}
          </Text>
          {running() && props.onPause ? action("pause", () => props.onPause?.()) : null}
          {props.status === "paused" && props.onResume ? action("resume", () => props.onResume?.()) : null}
          {["failed", "cancelled"].includes(props.status) && props.onRetry ? action("retry", () => props.onRetry?.()) : null}
          {["queued", "running", "paused"].includes(props.status) && props.onCancel ? action("cancel", () => props.onCancel?.()) : null}
          {props.actions}
        </View>
        <Progress size="small" value={props.status === "completed" ? 100 : props.completed}
          max={props.status === "completed" ? 100 : props.total} indeterminate={running() && props.total === undefined}
          status={props.status === "failed" ? "failed" : props.status === "completed" ? "completed" : running() ? "running" : "idle"} />
        {props.status === "failed" && props.error
          ? <Text style={{ ...typography.body, color: token("destructive") }}>{props.error}</Text> : null}
      </View>
    );
  });

/** Gate decorative work at the owning page and window, independently of data acquisition. */
export function useDesktopMotionActive() {
  const page = usePageActive();
  const info = useWindowInfo();
  const theme = useTheme();
  return computed(() => {
    const win = info.state;
    // Native window state is more precise than the application-wide
    // inactive flag, especially with multiple windows.
    return page() && lifecycle() !== "background" && theme.motion !== "reduced"
      && (win ? win.visible && !win.minimized && win.focused : lifecycle() === "active");
  });
}

export interface DesktopGaugeProps extends TailwindProps {
  /** Set false for a clipped or inactive item. It still displays the current reading. */
  active?: boolean;
  variant: "battery" | "signal" | "meter" | "pulse" | "clock" | "scan";
  /** 0..1, or null when the source is unavailable. Clock values are fractions of one revolution. */
  value: number | null;
  label: string;
  offlineLabel?: string;
  format?: (value: number) => string;
  duration?: number;
  color?: string;
  size?: number;
  testID?: string;
}

/** Only animate toward actual supplied readings. There is no sampling timer or implicit sensor access. */
export const DesktopGauge = /* @__PURE__ */ defineStyledComponent<DesktopGaugeProps>("designs.desktop.Gauge", [], props => {
  const theme = useTheme();
  const active = useDesktopMotionActive();
  const i18n = useI18n();
  const value = () => props.value == null || !Number.isFinite(props.value) ? null : Math.max(0, Math.min(1, props.value));
  const dim = () => props.size && Number.isFinite(props.size) ? Math.max(16, props.size) : 52;
  let previous = value();
  const level = createAnimatedValue(previous ?? 0);
  const text = () => value() === null ? props.offlineLabel ?? (i18n.locale().startsWith("zh") ? "无数据" : "No data")
    : props.format?.(value()!) ?? Math.round(value()! * 100) + "%";
  effect(() => {
    const next = value();
    const duration = props.duration ?? theme.transitions.control ?? 280;
    if (next === null || !active() || props.active === false || !Number.isFinite(duration) || duration <= 0) {
      level.set(next ?? 0);
    } else if (next !== previous) {
      void level.timing(next, { duration, easing: theme.transitions.easing ?? "easeOut" });
    }
    previous = next;
  });
  return (
    <View class={props.class} classList={props.classList} testID={props.testID}
      accessible role="summary" accessibilityLabel={props.label + " · " + text()}
      style={{ flexDirection: "row", alignItems: "center", gap: 9 }}>
      <Canvas accessibilityElementsHidden style={{ width: dim(), height: dim() }} draw={(cx, { width, height }) => {
        cx.scale(width / 52, height / 52);
        cx.fillStyle = cx.strokeStyle = theme.appearance === "highContrast" ? theme.tokens.text : props.color ?? theme.tokens.accent;
        cx.lineWidth = 2.4;
        cx.lineCap = "round";
        if (value() === null) {
          cx.beginPath(); cx.moveTo(10, 26); cx.lineTo(42, 26); cx.stroke();
          return;
        }
        switch (props.variant) {
          case "battery":
            cx.beginPath(); cx.roundRect(3, 14, 41, 24, 5); cx.stroke();
            cx.fillRect(47, 22, 3, 8);
            cx.fillRect(7, 18, level.mul(33), 16);
            break;
          case "signal":
            for (let i = 0; i < 5; i++) {
              cx.globalAlpha = level.mul(5).sub(i).interpolate({ inputRange: [0, 1], outputRange: [0.16, 1] });
              cx.fillRect(4 + i * 9, 38 - i * 8, 6, 7 + i * 8);
            }
            break;
          case "meter":
            for (let i = 0; i < 7; i++) {
              const h = level.mul([9, 16, 11, 23, 14, 19, 7][i]).add(1);
              cx.fillRect(3 + i * 7, h.mul(-1).add(26), 4, h.mul(2));
            }
            break;
          case "pulse":
            cx.globalAlpha = 0.2;
            cx.beginPath(); cx.arc(26, 26, level.mul(14).add(10), 0, Math.PI * 2); cx.fill();
            cx.globalAlpha = 1;
            cx.beginPath(); cx.arc(26, 26, level.mul(4).add(6), 0, Math.PI * 2); cx.fill();
            break;
          case "scan":
            for (const r of [6, 11, 16, 21]) {
              cx.beginPath(); cx.arc(26, 24, r, Math.PI * 0.65, Math.PI * 2.25); cx.stroke();
            }
            cx.fillRect(2, level.mul(42).add(4), 48, 3);
            break;
          case "clock":
            cx.translate(26, 26);
            cx.beginPath(); cx.arc(0, 0, 21, 0, Math.PI * 2); cx.stroke();
            cx.rotate(level.mul(2 * Math.PI));
            cx.beginPath(); cx.moveTo(0, 4); cx.lineTo(0, -16); cx.stroke();
        }
      }} />
      <Text style={{ ...typography.body, color: theme.tokens.text }}>{text()}</Text>
    </View>
  );
});
