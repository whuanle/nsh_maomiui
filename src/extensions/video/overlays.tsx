import { computed, linkedSignal, signal, Text, token, View, type MouseEvent } from "nsh";
import { defineStyledComponent, Slider, useI18n, useLayoutWidth, useTheme, type TailwindProps } from "maomi-ui";

export function formatMediaTime(seconds: number) {
  if (!Number.isFinite(seconds) || seconds < 0) return "–";
  const pad = (n: number) => String(Math.floor(n)).padStart(2, "0");
  const minutes = Math.floor(seconds / 60);
  return (minutes >= 60 ? Math.floor(minutes / 60) + ":" + pad(minutes % 60) : minutes) + ":" + pad(seconds % 60);
}

export interface VideoTimelineProps extends TailwindProps {
  position: number;
  duration: number;
  onSeek(seconds: number): void;
  /** Optional time markers, e.g. the positions of annotations. */
  markers?: readonly number[];
  disabled?: boolean;
  /** High-contrast track for controls overlaid on a picture. */
  overlay?: boolean;
  accessibilityLabel?: string;
  testID?: string;
}

/** Keep the thumb under the pointer while the decoder advances. Seek only on release. */
export const VideoTimeline = defineStyledComponent<VideoTimelineProps>("video.VideoTimeline", [], props => {
  const layout = useLayoutWidth();
  const i18n = useI18n();
  const duration = () => Number.isFinite(props.duration) && props.duration > 0 ? props.duration : 0;
  const disabled = computed(() => !!props.disabled || !duration());
  // Drop pending input when a source is replaced or stops being seekable.
  const reset = (): number | undefined => { disabled(); return undefined; };
  const draft = linkedSignal(reset);
  const hover = linkedSignal(reset);
  const preview = () => draft() ?? hover();
  const position = () => Math.max(0, Math.min(duration(), draft() ?? (Number.isFinite(props.position) ? props.position : 0)));
  const ratio = (s: number) => duration() ? Math.min(1, Math.max(0, s / duration())) : 0;
  function move(event: MouseEvent) {
    if (!disabled() && layout.width()) hover.set(Math.max(0, Math.min(1, event.position.x / layout.width())) * duration());
  }
  return <View class={props.class} classList={props.classList} onLayout={layout.onLayout} onMouseEnter={move} onMouseMove={move} onMouseLeave={() => hover.set(undefined)}>
    <Slider testID={props.testID} size="small" min={0} max={duration() || 1} step={0.1} value={position()}
      accessibilityLabel={props.accessibilityLabel ?? (i18n.locale().startsWith("zh") ? "播放进度" : "Position")}
      disabled={disabled()} indicatorClass={props.overlay ? "bg-white/35!" : undefined}
      thumbClass={props.overlay ? "bg-primary! border-white!" : undefined}
      onChange={value => { if (typeof value === "number") draft.set(value); }}
      onChangeEnd={() => {
        const target = draft();
        draft.set(undefined);
        if (!disabled() && target !== undefined) props.onSeek(target);
      }} />
    {!disabled() && props.markers?.map(s => s > 0 && s < duration() ? <View accessibilityElementsHidden
      style={{ pointerEvents: "none", position: "absolute", top: "50%", marginTop: -3, marginLeft: -1,
        left: `${ratio(s) * 100}%`, width: 2, height: 6, borderRadius: 1, backgroundColor: props.overlay ? "#fff" : token("foreground") }} /> : null)}
    <If when={!disabled() && preview() !== undefined}>
      <View testID={props.testID && props.testID + "-preview"} style={{ position: "absolute", bottom: "100%",
        pointerEvents: "none", left: Math.max(0, Math.min(layout.width() - 76, ratio(preview() ?? 0) * layout.width() - 38)),
        width: 76, paddingVertical: 6, borderRadius: 6, backgroundColor: "#10131beb", alignItems: "center" }}>
        <Text style={{ color: "#ffffff", fontSize: 13, fontWeight: "600" }}>{formatMediaTime(preview() ?? 0)}</Text>
      </View>
    </If>
  </View>;
});

export interface DanmakuItem {
  time: number;
  text: string;
  color?: string;
  mode?: "scroll" | "top";
}

export interface DanmakuProps extends TailwindProps {
  items: readonly DanmakuItem[];
  /** Current media time in seconds. Pausing or seeking needs no separate timer. */
  position: number;
  opacity?: number;
  testID?: string;
}

/** Place inside a video frame. Keep the bottom clear for subtitles and controls. */
export const Danmaku = defineStyledComponent<DanmakuProps>("video.Danmaku", [], props => {
  const theme = useTheme();
  const width = signal(0);
  const lanes = signal(4);
  const sorted = computed(() => props.items.filter(item => item.text.trim() && Number.isFinite(item.time) && item.time >= 0)
    .sort((a, b) => a.time - b.time));
  // Binary search keeps seeks independent of how many comments preceded them.
  const active = computed(() => {
    const list = sorted(), now = props.position, count = lanes();
    let lo = 0, hi = list.length;
    while (lo < hi) {
      const mid = (lo + hi) >>> 1;
      if (list[mid].time <= now) lo = mid + 1;
      else hi = mid;
    }
    const visible: (DanmakuItem | undefined)[] = [];
    for (let i = lo - 1; i >= Math.max(0, lo - count) && list[i].time > now - 6; i--) visible[i % count] = list[i];
    return visible;
  });
  function lane(i: number) {
    const entry = computed(() => active()[i]);
    // Only remount a line when the comment changes. Animate between native progress events.
    return () => {
      const item = entry();
      if (!item) return null;
      const fixed = () => item.mode === "top" || theme.motion !== "normal";
      return <View style={{ position: "absolute", left: 0, top: 16 + i * 30, width: "100%", alignItems: fixed() ? "center" : "flex-end",
        transform: [{ translateX: fixed() ? 0 : -(props.position - item.time) * width() / 6 }],
        transitionProperty: "transform", transitionTimingFunction: "linear", transitionDuration: fixed() ? 0 : 150 }}>
        <Text style={{ color: item.color ?? "#ffffff", textShadow: "0 1px 3px #000000, 1px 0 2px #000000",
          maxWidth: "95%", marginHorizontal: 14, fontSize: 19, fontWeight: "700", numberOfLines: 1, textOverflow: "ellipsis" }}>{item.text}</Text>
      </View>;
    };
  }
  return <View class={props.class} classList={props.classList} testID={props.testID} accessibilityElementsHidden onLayout={({ bounds: { size } }) => {
    width.set(size.width);
    lanes.set(Math.max(1, Math.min(6, Math.floor((size.height - 110) / 30))));
  }} style={{ position: "absolute", top: 0, bottom: 0, left: 0, right: 0, overflow: "hidden",
    pointerEvents: "none", opacity: props.opacity ?? 1 }}>
    {Array.from({ length: 6 }, (_, i) => lane(i))}
  </View>;
});
