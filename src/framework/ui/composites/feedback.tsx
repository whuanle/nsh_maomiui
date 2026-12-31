import { StyleContext, feedbackProps, useComponentStyles, useProviderStyles } from "../design/component-styles";
import { tw, focusRing, StyledContent, type TailwindProps } from "../design/tailwind";
import { AnimatedValue, cleanup, computed, context, Overlay, safeAreaInsets, signal, Text, token, View, type JSX, type ViewStyle } from "nsh";
import { windowSize } from "../../platform/viewport";
import { Button as BaseButton, Toast, type ToastTransitionStatus } from "nsh/base";
import { Button } from "../controls/controls";
import { useI18n } from "../design/i18n";
import { typography, useTheme } from "../design/theme";
import { componentPalette, type ComponentColor, type ControlSize } from "../design/variants";

export type FeedbackLevel = "info" | "success" | "warning" | "error" | "loading";
export type NotifyPlacement = "topLeft" | "top" | "topRight" | "bottomLeft" | "bottom" | "bottomRight";
type Label = string | (() => string);
const read = (label: Label) => typeof label === "function" ? label() : label;

interface FeedbackAppearance extends TailwindProps {
  variant?: "solid" | "outlined" | "filled";
  color?: ComponentColor;
  size?: ControlSize;
  showIcon?: boolean;
  iconClass?: string;
}

interface FeedbackOptions extends FeedbackAppearance {
  key?: string;
  /** Seconds. Zero keeps this entry until it is dismissed or replaced. */
  duration?: number;
  onClose?: () => void;
}

export interface MessageOptions extends FeedbackOptions {
  labelClass?: string;
  content: Label;
}

export interface NotifyOptions extends FeedbackOptions {
  titleClass?: string;
  descriptionClass?: string;
  closeClass?: string;
  actionClass?: string;
  actionLabelClass?: string;
  progressClass?: string;
  title: Label;
  description?: Label;
  placement?: NotifyPlacement;
  showProgress?: boolean;
  action?: { text: Label; onClick: () => void };
}

/** Wire format shared with the Rust module. Callbacks stay on the TSX side. */
export interface FeedbackEvent {
  kind: "message" | "notify" | "dismissMessage" | "dismissNotify";
  key: string;
  level: FeedbackLevel;
  text: string;
  description?: string | null;
  duration?: number | null;
  placement?: NotifyPlacement;
}

interface Entry extends NotifyOptions {
  labelClass?: string;
  key: string;
  level: FeedbackLevel;
  status: ToastTransitionStatus;
  progress?: AnimatedValue;
}

interface Countdown {
  id?: number;
  remaining: number;
  started: number;
  progress?: AnimatedValue;
}

function createQueue(defaultSeconds: number, reducedMotion: () => boolean, limit: number) {
  const items = signal<Entry[]>([]);
  const timers = new Map<string, Countdown>();
  const hovered = new Set<string>();
  let sequence = 0;
  let disposed = false;

  function cancel(key: string) {
    const timer = timers.get(key);
    clearTimeout(timer?.id);
    if (timer?.progress) void timer.progress.stop();
    timers.delete(key);
  }

  function dismiss(key: string) {
    if (disposed) return false;
    const item = items().find(entry => entry.key === key);
    if (!item || item.status === "ending") return false;
    cancel(key);
    const remove = () => {
      timers.delete(key);
      hovered.delete(key);
      items.update(list => list.filter(entry => entry.key !== key));
    };
    if (reducedMotion()) remove();
    else {
      items.update(list => list.map(entry => entry === item ? { ...entry, status: "ending" } : entry));
      timers.set(key, { id: setTimeout(remove, 180), remaining: 0, started: 0 });
    }
    item.onClose?.();
    return true;
  }

  function resume(key: string, timer: Countdown) {
    timer.started = performance.now();
    timer.id = setTimeout(() => dismiss(key), timer.remaining);
    if (timer.progress) void timer.progress.timing(0, { duration: timer.remaining, easing: "linear" });
  }

  function pause(key: string, paused: boolean) {
    if (paused) hovered.add(key);
    else hovered.delete(key);
    const timer = timers.get(key);
    if (!timer || timer.remaining <= 0) return;
    if (paused && timer.id !== undefined) {
      clearTimeout(timer.id);
      if (timer.progress) void timer.progress.stop();
      timer.id = undefined;
      timer.remaining = Math.max(1, timer.remaining - (performance.now() - timer.started));
    } else if (!paused && timer.id === undefined) {
      resume(key, timer);
    }
  }

  function nextKey() {
    let key: string;
    do {
      key = "feedback-" + ++sequence;
    } while (items().some(entry => entry.key === key));
    return key;
  }

  function show(level: FeedbackLevel, options: NotifyOptions & { labelClass?: string }) {
    const key = options.key ?? nextKey();
    if (disposed) return key;
    const previous = items().find(entry => entry.key === key);
    if (previous?.placement !== options.placement) hovered.delete(key);
    const entering = !previous && !reducedMotion();
    const seconds = options.duration ?? defaultSeconds;
    const timed = seconds > 0 && Number.isFinite(seconds);
    const progress = options.showProgress && timed && !reducedMotion() ? new AnimatedValue(1) : undefined;
    const entry: Entry = { ...options, key, level, progress, status: entering ? "starting" : "present" };
    const moved = previous && previous.placement !== entry.placement;
    cancel(key);
    items.update(list => {
      if (moved) return [...list.filter(item => item !== previous), entry];
      return previous ? list.map(item => item === previous ? entry : item) : [...list, entry];
    });
    const present = () => {
      timers.delete(key);
      if (entering) items.update(list => list.map(item => item === entry ? { ...item, status: "present" } : item));
      if (timed) {
        const timer = { remaining: seconds * 1000, started: 0, progress };
        timers.set(key, timer);
        if (!hovered.has(key)) resume(key, timer);
      }
    };
    if (entering) {
      timers.set(key, { id: setTimeout(present, 160), remaining: 0, started: 0 });
    } else {
      present();
    }
    const active = items().filter(item => item.status !== "ending" && item.placement === entry.placement);
    if (active.length > limit) dismiss(active[0].key);
    return key;
  }

  cleanup(() => {
    disposed = true;
    hovered.clear();
    for (const key of timers.keys()) cancel(key);
    items.set([]);
  });

  return {
    items, show, pause, dismiss,
    destroy(key?: string) {
      if (key !== undefined) dismiss(key);
      else for (const item of items()) dismiss(item.key);
    },
  };
}

type Queue = ReturnType<typeof createQueue>;

function createApi(messages: Queue, notices: Queue) {
  const sheets = StyleContext() ?? (() => []);
  const showMessage = (level: FeedbackLevel) => (input: string | MessageOptions, duration?: number) => {
    const options: MessageOptions = typeof input === "string" ? { content: input, duration } : input;
    const styled = feedbackProps(sheets(), "Message", { ...options, type: level }, ["iconClass", "labelClass"]);
    return messages.show(level, { ...styled, title: options.content });
  };
  const showNotify = (level: FeedbackLevel) => (options: NotifyOptions) =>
    notices.show(level, {
      ...feedbackProps(sheets(), "Notify", { ...options, type: level }, [
        "iconClass", "titleClass", "descriptionClass", "closeClass", "actionClass", "actionLabelClass", "progressClass",
      ]),
      placement: options.placement ?? "topRight",
    });
  const message = {
    info: showMessage("info"), success: showMessage("success"), warning: showMessage("warning"),
    error: showMessage("error"), loading: showMessage("loading"), destroy: messages.destroy,
    open: (options: MessageOptions & { type?: FeedbackLevel }) => showMessage(options.type ?? "info")(options),
  };
  const notify = {
    info: showNotify("info"), success: showNotify("success"), warning: showNotify("warning"),
    error: showNotify("error"), loading: showNotify("loading"), destroy: notices.destroy,
    open: (options: NotifyOptions & { type?: FeedbackLevel }) => showNotify(options.type ?? "info")(options),
  };
  function dispatch(event: FeedbackEvent) {
    const { kind, key, text, level, description, placement } = event;
    const duration = event.duration ?? undefined;
    switch (kind) {
      case "message": message[level]({ key, content: text, duration }); break;
      case "notify": notify[level]({ key, title: text, description: description ?? undefined, duration, placement }); break;
      case "dismissMessage": message.destroy(key); break;
      case "dismissNotify": notify.destroy(key); break;
    }
  }
  return { message, notify, dispatch };
}

export type FeedbackApi = ReturnType<typeof createApi>;
const FeedbackContext = context<(() => FeedbackApi) | null>(null);

export function useFeedback(): FeedbackApi {
  const api = FeedbackContext();
  if (!api) throw new Error("useFeedback requires a FeedbackProvider in this window");
  return api();
}

function feedbackStyles(props: FeedbackAppearance, level: FeedbackLevel, highContrast: boolean) {
  const tones = { success: "green", warning: "gold", info: "primary", error: "danger", loading: "primary" } as const;
  const palette = componentPalette(props.color ?? tones[level], highContrast);
  const surface: ViewStyle = {};
  if (props.variant) {
    const outlined = props.variant === "outlined";
    surface.borderRadius = 9;
    surface.borderWidth = outlined || highContrast ? 1 : 0;
    surface.borderColor = palette.ink;
    surface.backgroundColor = outlined ? token("card") : props.variant === "solid" ? palette.ink : palette.fill;
  }
  const text = props.variant === "solid" ? palette.onSolid : props.variant === "filled" ? palette.softInk
    : props.variant === "outlined" ? palette.ink : token("popover-foreground");
  const icon = props.variant ? text : !props.color && level === "success" ? token("chart-2")
    : !props.color && level === "warning" ? token("chart-4") : palette.ink;
  const extra = props.size === "small" ? -4 : props.size === "large" ? 4 : 0;
  return { surface, text, icon, extra, secondary: props.variant ? text : token("muted-foreground") };
}

function StatusIcon(props: { level: FeedbackLevel; color: string; iconClass?: string }) {
  const theme = useTheme();
  const glyph = { success: "✓", warning: "!", info: "i", error: "×", loading: "↻" };
  return (
    <View accessibilityElementsHidden class={tw(props.iconClass, props.level === "loading" && theme.motion === "normal" ? "animate-spin" : "")}
      style={{ width: 18, height: 18, borderRadius: 9, borderWidth: 1.5, borderColor: props.color,
        alignItems: "center", justifyContent: "center" }}>
      <Text style={{ fontSize: 13, lineHeight: 16, fontWeight: "700", color: props.color }}>{glyph[props.level]}</Text>
    </View>
  );
}

type MessageProps = FeedbackAppearance & Pick<MessageOptions, "content" | "labelClass"> & { type?: FeedbackLevel };
type NotifyProps = Omit<NotifyOptions, "placement" | "showProgress" | "progressClass" | "duration" | "key"> & {
  type?: FeedbackLevel;
  closeTestID?: string;
};

export function Message(source: MessageProps) {
  const props = useComponentStyles("Message", source, "iconClass", "labelClass");
  return messageBody(props, false);
}

function messageBody(props: MessageProps, queued: boolean) {
  const theme = useTheme();
  const styles = computed(() => feedbackStyles(props, props.type ?? "info", theme.appearance === "highContrast"));
  return (
    <View class={queued ? undefined : tw(props)} style={[{ flexDirection: "row", alignItems: "center", gap: 9,
      paddingHorizontal: 15 + styles().extra, paddingVertical: 10 + styles().extra }, !queued && styles().surface]}>
      {props.showIcon === false ? null : <StatusIcon level={props.type ?? "info"} color={styles().icon} iconClass={props.iconClass} />}
      <Text class={tw(props.labelClass)} style={{ ...typography.body, flexShrink: 1, color: styles().text }}>{read(props.content)}</Text>
    </View>
  );
}

export function Notify(source: NotifyProps) {
  const props = useComponentStyles("Notify", source,
    "titleClass", "descriptionClass", "closeClass", "actionClass", "actionLabelClass", "iconClass");
  return notifyBody(props, false);
}

function notifyBody(props: NotifyProps, queued: boolean) {
  const i18n = useI18n();
  const theme = useTheme();
  const styles = computed(() => feedbackStyles(props, props.type ?? "info", theme.appearance === "highContrast"));
  return (
    <View class={queued ? undefined : tw(props)} style={[{ flexDirection: "row", alignItems: "flex-start", gap: 10,
      padding: 14 + styles().extra }, !queued && styles().surface]}>
      {props.showIcon === false ? null : <StatusIcon level={props.type ?? "info"} color={styles().icon} iconClass={props.iconClass} />}
      <View style={{ flex: 1, gap: 6 }}>
        <Text class={tw(props.titleClass)} style={{ ...typography.subtitle, fontWeight: "600", color: styles().text }}>{read(props.title)}</Text>
        {props.description ? <Text class={tw(props.descriptionClass)} style={{ ...typography.body, color: styles().secondary }}>{read(props.description)}</Text> : null}
        {props.action ? (
          <View style={{ alignSelf: "flex-end", paddingTop: 6 }}>
            <Button size="small" class={props.actionClass} labelClass={props.actionLabelClass}
              variant={props.variant === "solid" ? "outlined" : "solid"} color={props.color}
              label={read(props.action.text)} onPress={() => props.action?.onClick()} />
          </View>
        ) : null}
      </View>
      {props.onClose ? (
        <BaseButton class={tw(props.closeClass, focusRing + " hover:opacity-75!")} testID={props.closeTestID} accessibilityLabel={i18n.t("window.close")}
          onPress={() => props.onClose?.()}
          style={{ width: 24, height: 24, alignItems: "center", justifyContent: "center", borderRadius: 5 }}>
          <Text style={{ fontSize: 18, color: styles().secondary }}>×</Text>
        </BaseButton>
      ) : null}
    </View>
  );
}

function FeedbackCard(props: { item: Entry; queue: Queue; compact: boolean }) {
  const theme = useTheme();
  const styles = computed(() => feedbackStyles(props.item, props.item.level, theme.appearance === "highContrast"));
  const key = props.item.key;
  const close = () => props.queue.dismiss(key);
  const action = () => {
    const current = props.item.action;
    if (!current) return;
    return {
      text: current.text,
      onClick: () => {
        if (close()) current.onClick();
      },
    };
  };
  return (
    <Toast testID={(props.compact ? "message-" : "notify-") + key}
      transitionStatus={props.item.status}
      accessibilityLabel={[read(props.item.title), read(props.item.description ?? "")].filter(Boolean).join(". ")}
      class={tw(props.item, theme.motion === "normal" ? "shadow-lg transition-all duration-150 ease-out" : "shadow-lg")}
      startingClass={props.compact ? "opacity-0 -translate-y-2" : "opacity-0 scale-95"}
      endingClass="opacity-0 scale-95" swipeDirection={null}
      onMouseEnter={() => props.queue.pause(key, true)} onMouseLeave={() => props.queue.pause(key, false)}
      style={{ maxWidth: "100%", width: props.compact ? undefined : 352, borderRadius: 9,
        backgroundColor: token("popover"), borderColor: token("border"), borderWidth: 1, ...styles().surface }}>
      {props.compact
        ? messageBody({ ...props.item, type: props.item.level, content: props.item.title }, true)
        : notifyBody({ ...props.item, type: props.item.level, action: action(), onClose: close, closeTestID: "notify-close-" + key }, true)}
      {props.item.progress ? (
        <View class={tw(props.item.progressClass)} testID={"notify-progress-" + key} style={{ height: 3, marginHorizontal: 8, borderRadius: 2,
          backgroundColor: props.item.variant || props.item.color ? styles().icon : token("primary"),
          transformOrigin: "left center", transform: [{ scaleX: props.item.progress }] }} />
      ) : null}
    </Toast>
  );
}

const placements: NotifyPlacement[] = ["topLeft", "top", "topRight", "bottomLeft", "bottom", "bottomRight"];

export function FeedbackProvider(source: TailwindProps & { children?: JSX.Element; top?: number; maxCount?: number }) {
  const props = useProviderStyles("FeedbackProvider", source);
  const theme = useTheme();
  const limit = props.maxCount && Number.isFinite(props.maxCount) ? Math.max(1, Math.floor(props.maxCount)) : 4;
  const messages = createQueue(3, () => theme.motion === "reduced", limit);
  const notices = createQueue(4.5, () => theme.motion === "reduced", limit);
  const api = () => createApi(messages, notices);
  // Keep the page in its own child branch so adding or removing overlays preserves its owner.
  return (
    <>
      <FeedbackContext.Provider value={api}><StyledContent source={props}>{props.children}</StyledContent></FeedbackContext.Provider>
      <FeedbackLayers messages={messages} notices={notices} top={props.top} />
    </>
  );
}

function FeedbackLayers(props: { messages: Queue; notices: Queue; top?: number }) {
  const { messages, notices } = props;
  const insets = safeAreaInsets();
  const height = signal(0);
  const top = () => insets().top + (props.top ?? 16);
  const at = (position: NotifyPlacement) => notices.items().filter(item => item.placement === position);
  return (
    <>
      <If when={messages.items().length > 0}>
        <Overlay style={{ top: top(), left: insets().left + 12, right: insets().right + 12,
          alignItems: "center", gap: 8, pointerEvents: "box-none" }}
          onLayout={({ bounds }) => height.set(bounds.size.height)}>
          <Each of={messages.items()} key={(item: Entry) => item.key}>
            {item => <FeedbackCard compact item={item()} queue={messages} />}
          </Each>
        </Overlay>
      </If>
      {placements.map(position => {
        const bottom = position.startsWith("bottom");
        const align = position.endsWith("Left") ? "flex-start" : position.endsWith("Right") ? "flex-end" : "center";
        const offset = () => messages.items().length && (position === "top" || windowSize().width < 1080) ? height() + 10 : 0;
        return (
          <If when={at(position).length > 0}>
            <Overlay style={{ left: insets().left + 16, right: insets().right + 16, pointerEvents: "box-none",
              top: bottom ? undefined : top() + offset(), bottom: bottom ? insets().bottom + 16 : undefined,
              alignItems: align, gap: 10, flexDirection: bottom ? "column-reverse" : "column" }}>
              <Each of={at(position)} key={(item: Entry) => item.key}>
                {item => <FeedbackCard compact={false} item={item()} queue={notices} />}
              </Each>
            </Overlay>
          </If>
        );
      })}
    </>
  );
}
