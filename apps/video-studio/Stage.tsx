import { cleanup, effect, keymap, linkedSignal, signal, Text, token, View, type Signal } from "nsh";
import { Button, Popover, Slider, useLayoutWidth, useTheme } from "maomi-ui";
import { Button as Trigger } from "nsh/base";
import { Danmaku, formatMediaTime as clock, VideoTimeline } from "maomi-ui-video";
import type { Playback } from "../../cases/media-desk";
import { Icon, row, Tool } from "./Icons";
import type { useReview } from "./Review";

const speeds = [2, 1.75, 1.5, 1.25, 1, 0.75, 0.5];
function Speed(props: { player: Playback; open: Signal<boolean> }) {
  const { rate } = props.player;
  return <Popover size="small" placement="top" open={props.open()} onOpenChange={props.open.set} trigger={
    <Trigger testID="media-speed" accessibilityLabel="播放倍速"
      hoverStyle={{ backgroundColor: "#ffffff22" }} style={{ paddingHorizontal: 9, height: 34, borderRadius: 6, cursor: "pointer", justifyContent: "center" }}>
      <Text style={{ color: rate() === 1 ? "#fff" : token("primary"), fontSize: 14, fontWeight: "600" }}>{rate() === 1 ? "倍速" : rate() + "×"}</Text>
    </Trigger>}>
    {speeds.map(n => <View role="button" testID={"speed-" + n} focusable accessibilityState={{ selected: rate() === n }}
      onPress={() => { rate.set(n); props.open.set(false); }} hoverStyle={{ backgroundColor: "#ffffff12" }}
      style={{ ...row, height: 32, paddingHorizontal: 10, borderRadius: 5, backgroundColor: rate() === n ? token("accent") : "transparent", cursor: "pointer" }}>
      <Text style={{ flex: 1, color: rate() === n ? token("primary") : token("foreground"), fontSize: 14 }}>{n === 1 ? "1.0×  正常" : n + "×"}</Text>
      {rate() === n ? <Icon name="check" size={16} color={token("primary")} /> : null}
    </View>)}
  </Popover>;
}

export function Stage(props: { player: Playback; review: ReturnType<typeof useReview>; theater: Signal<boolean>; height: number }) {
  const p = props.player;
  const theme = useTheme();
  const { book, visible, opacity, markers } = props.review;
  const layout = useLayoutWidth();
  const compact = () => layout.width() < 639;
  const speed = linkedSignal(() => { p.item(); p.full(); return false; });
  const idle = linkedSignal(() => { p.paused(); p.full(); p.item(); return false; });
  const overControls = signal(false);
  const show = () => !idle() || p.paused() || !p.ready() || overControls() || speed() || p.buffering();
  const failed = () => p.phase() === "error" || p.phase() === "stopped";
  const wide = () => props.theater() || p.full();
  const hint = linkedSignal(() => { p.item(); return ""; });
  let timer: number | undefined, click: number | undefined, hintTimer: number | undefined;
  function feedback(text: string) {
    clearTimeout(hintTimer);
    hint.set(text);
    hintTimer = setTimeout(() => hint.set(""), 950);
    reveal();
  }
  const scheduleHide = () => {
    clearTimeout(timer);
    timer = setTimeout(() => idle.set(true), 2600);
  };
  const reveal = () => {
    idle.set(false);
    scheduleHide();
  };
  effect(() => {
    p.paused();
    p.full();
    p.item();
    clearTimeout(click);
    scheduleHide();
  });
  cleanup(() => { clearTimeout(timer); clearTimeout(click); clearTimeout(hintTimer); });
  function press(count: number) {
    reveal();
    clearTimeout(click);
    if (count === 2) return p.fullscreen();
    if (count === 0) return p.toggle();
    if (count === 1) click = setTimeout(p.toggle, 230);
  }
  function changeVolume(value: number) {
    p.volume.set(Math.min(100, Math.max(0, value)));
    p.muted.set(p.volume() === 0);
    feedback("音量  " + p.volume() + "%");
  }
  function mute() {
    if (p.volume() === 0) changeVolume(60);
    else p.muted.set(!p.muted());
    feedback(p.muted() ? "已静音" : "音量  " + p.volume() + "%");
  }
  function skip(delta: number) {
    if (!p.canSeek()) return;
    p.seek(p.playhead() + delta);
    feedback((delta > 0 ? "快进  " : "后退  ") + clock(p.playhead()) + " / " + clock(p.duration()));
  }
  function theater() {
    props.theater.set(!props.theater());
    reveal();
  }
  keymap.bind({
    f: p.fullscreen, m: mute, d: () => visible.set(!visible()),
    w: () => { if (!p.full()) theater(); },
    escape: () => {
      if (speed()) speed.set(false);
      else if (p.full()) p.fullscreen();
      else if (props.theater()) theater();
    },
  }, { when: "notEditing" });
  keymap.bind({
    left: () => skip(-5), right: () => skip(5),
    up: () => changeVolume(p.volume() + 5), down: () => changeVolume(p.volume() - 5),
  }, { when: "notEditing", repeat: true });

  return <View testID="media-stage" onLayout={layout.onLayout} onMouseMove={reveal} onMouseEnter={reveal}
    style={{ height: props.height, width: "100%", alignItems: "center", justifyContent: "center", backgroundColor: "#080b10",
      overflow: "hidden", borderTopLeftRadius: wide() ? 0 : 12, borderTopRightRadius: wide() ? 0 : 12 }}>
    {p.picture()}
    <If when={p.item().kind === "audio" && p.ready()}>
      <View style={{ position: "absolute", gap: 10, alignItems: "center" }}>
        <Icon name="sound" size={48} color={token("primary")} />
        <Text style={{ fontSize: 11, color: "#a5b4c6", letterSpacing: 3 }}>AUDIO</Text>
        <Text style={{ fontSize: 18, color: "#fff", fontWeight: "600" }}>{p.item().title}</Text>
      </View>
    </If>
    <If when={p.ready() && visible() && book().comments().length > 0}>
      <Danmaku testID="danmaku-layer" position={p.playhead()} items={book().comments()} opacity={opacity() / 100} />
    </If>
    <If when={!!p.caption() && p.ready()}>
      <View style={{ position: "absolute", bottom: show() ? 86 : 20, maxWidth: "92%", backgroundColor: "#000000b0", borderRadius: 5, padding: 6 }}>
        <Text testID="media-caption" style={{ color: "#fff", textAlign: "center", fontSize: p.large() ? 24 : 17 }}>{p.caption()}</Text>
      </View>
    </If>
    <If when={p.ready()}>
      <View testID="media-surface" role="button" accessibilityLabel={p.paused() ? "播放画面" : "暂停画面"} onPress={e => press(e.clickCount)}
        style={{ position: "absolute", top: 0, bottom: 0, left: 0, right: 0, alignItems: "center", justifyContent: "center",
          cursor: show() ? "pointer" : "none" }}>
        <If when={p.paused() && p.item().kind !== "audio"}>
          <View style={{ width: compact() ? 54 : 66, height: compact() ? 54 : 66, borderRadius: 34, backgroundColor: "#090e1a82",
            borderWidth: 1, borderColor: "#ffffff4d", alignItems: "center", justifyContent: "center", pointerEvents: "none" }}>
            <Icon name={p.phase() === "ended" ? "replay" : "play"} size={compact() ? 26 : 32} />
          </View>
        </If>
      </View>
    </If>
    <If when={!!hint() && p.ready()}>
      <View style={{ position: "absolute", bottom: 92, paddingVertical: 7, paddingHorizontal: 13, borderRadius: 7,
        backgroundColor: "#050810bb", pointerEvents: "none" }}>
        <Text testID="media-feedback" style={{ color: "#fff", fontSize: 14, fontWeight: "600" }}>{hint()}</Text>
      </View>
    </If>
    <If when={p.hasSource() && (p.phase() === "loading" || p.buffering())}>
      <View style={{ position: "absolute", backgroundColor: "#070c17c9", paddingHorizontal: 15, paddingVertical: 9, borderRadius: 8 }}>
        <Text style={{ color: "#fff", fontSize: 14 }}>{p.buffering() ? "正在缓冲…" : "正在载入…"}</Text>
      </View>
    </If>
    <If when={failed()}>
      <View style={{ ...row, gap: 8, position: "absolute", top: props.height / 2 + 26 }}>
        <Button testID="media-retry" size="small" label={p.phase() === "error" ? "重试" : "重新播放"} onPress={p.retry} />
        {p.phase() === "error" && p.item().src.startsWith("file:") ?
          <Button testID="media-authorize" size="small" label="授权本地文件" appearance="secondary" onPress={() => void p.authorize()} /> : null}
      </View>
    </If>
    <If when={p.full() && show()}>
      <View style={{ ...row, position: "absolute", left: 0, right: 0, top: 0, gap: 18, padding: 22, paddingBottom: 46,
        backgroundImage: "linear-gradient(180deg, #000000a6, #00000000)" }}>
        <Text style={{ flex: 1, fontSize: 20, fontWeight: "600", color: "#fff", numberOfLines: 1 }}>{p.item().title}</Text>
        <Tool id="fullscreen-comments" icon="message" label="切换弹幕  D" active={visible()} action={() => visible.set(!visible())} />
      </View>
    </If>
    <View testID="media-controls" onMouseEnter={() => overControls.set(true)} onMouseLeave={() => { overControls.set(false); reveal(); }}
      onFocusIn={reveal} style={{ position: "absolute", left: 0, right: 0, bottom: 0, paddingTop: 32,
        paddingHorizontal: compact() ? 12 : 18, paddingBottom: 10, opacity: show() ? 1 : 0, pointerEvents: show() ? "auto" : "none",
        transitionProperty: "opacity", transitionDuration: theme.motion === "normal" ? 160 : 0,
        backgroundImage: "linear-gradient(180deg, #00000000, #05081193 48%, #03060deb)" }}>
      <If when={!p.live()}>
        <VideoTimeline testID="media-timeline" overlay markers={markers()} position={p.playhead()} duration={p.duration()}
          disabled={!p.canSeek()} onSeek={p.seek} />
      </If>
      <View style={{ ...row, gap: compact() ? 0 : 5 }}>
        <Tool id="media-play" icon={p.phase() === "ended" ? "replay" : p.paused() ? "play" : "pause"} size={23}
          label={p.paused() ? "播放  Space" : "暂停  Space"} disabled={!p.ready()} action={p.toggle} />
        <Tool id="media-stop" icon="stop" label="停止" size={18} disabled={p.phase() === "stopped"} action={p.stop} />
        {!p.live() ? <Tool id="media-forward" icon="forward" size={18} label="快进 5 秒  →" disabled={!p.canSeek()} action={() => skip(5)} /> : null}
        <Text testID="media-time" style={{ fontSize: 13, fontWeight: "500", color: "#fafbff", marginLeft: 4 }}>
          {p.live() ? "直播" : clock(p.playhead()) + " / " + clock(p.duration())}
        </Text>
        <View style={{ flex: 1 }} />
        <If when={!p.live()}>
          <Speed player={p} open={speed} />
          {!compact() ? <Tool id="media-loop" icon="loop" label={p.repeat() ? "关闭单片循环" : "单片循环"} active={p.repeat()}
            action={() => p.repeat.set(!p.repeat())} /> : null}
        </If>
        <Tool id="media-mute" icon={p.muted() || !p.volume() ? "mute" : "volume"}
          label={p.muted() ? "取消静音  M" : "静音  M"} action={mute} />
        <If when={!compact()}>
          <View style={{ width: 78, marginRight: 8 }}>
            <Slider testID="media-volume" size="small" min={0} max={100} step={1} value={p.volume()}
              indicatorClass="bg-white/30!" thumbClass="bg-white! border-white!" rangeClass="bg-white!"
              accessibilityLabel="音量" onChange={value => { if (typeof value === "number") changeVolume(value); }} />
          </View>
        </If>
        <Tool id="media-sidecar" icon="subtitles" label="加载外挂字幕" active={!!p.captions().length} action={() => void p.pick(true)} />
        {!p.full() ? <Tool id="media-theater" icon={props.theater() ? "normal" : "theater"} label={props.theater() ? "退出宽屏  W" : "宽屏模式  W"} action={theater} /> : null}
        <Tool id="media-fullscreen" icon={p.full() ? "shrink" : "expand"} size={22} label={p.full() ? "退出全屏  F" : "全屏  F"}
          action={p.fullscreen} disabled={!p.window} />
      </View>
    </View>
  </View>;
}
