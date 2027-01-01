import { cleanup, computed, keymap, signal, Text, token, View } from "nsh";
import { currentWindow, FileDialog } from "nsh/desktop";
import { readFile, stat } from "fs/promises";
import { fileURLToPath } from "url";
import { Button, Select, Slider, TextField, typography, useI18n } from "maomi-ui";
import { canMount, PlatformGate } from "maomi-ui/platform";
import {
  canMountVideo, mediaItem, mediaPath, parseMediaPlaylist, parseSubtitles, subtitleAt, Video,
  type MediaDecoder, type MediaItem, type MediaTrack, type MediaTracks, type SubtitleCue, type VideoRef,
} from "maomi-ui-video";

interface StudioProps {
  dawn: string;
  decoder?: MediaDecoder;
  samples?: { label: string; src: string }[];
  onMetric?: (event: "loaded" | "advanced" | "buffering" | "resumed", elapsedMs: number, seconds: number) => void;
}

function clock(seconds: number) {
  if (!Number.isFinite(seconds) || seconds < 0) return "–";
  return Math.floor(seconds / 60) + ":" + String(Math.floor(seconds % 60)).padStart(2, "0");
}

async function readText(src: string, signal: AbortSignal) {
  const maxBytes = 4 * 1024 * 1024;
  if (src.startsWith("file:")) {
    const path = fileURLToPath(src);
    if ((await stat(path)).size > maxBytes) throw new RangeError("Text file too large");
    return { src, text: await readFile(path, "utf8") };
  }
  if (!/^https?:/.test(src)) throw new Error("Unsupported source");
  const response = await fetch(src, { signal });
  const finalURL = response.url || src;
  if (!response.ok || !/^https?:/.test(finalURL) ||
      Number(response.headers.get("content-length")) > maxBytes || !response.body) {
    await response.body?.cancel();
    throw new Error("Unreadable source");
  }
  // Bound chunked transfers too. Stop fetching a stale playlist or subtitle on switch.
  const reader = response.body.getReader();
  const cancel = () => { void reader.cancel().catch(() => {}); };
  signal.addEventListener("abort", cancel);
  try {
    const decoder = new TextDecoder();
    let bytes = 0, text = "";
    while (!signal.aborted) {
      const { value, done } = await reader.read();
      if (done) return { src: finalURL, text: text + decoder.decode() };
      bytes += value.byteLength;
      if (bytes > maxBytes) {
        cancel();
        throw new RangeError("Text file too large");
      }
      text += decoder.decode(value, { stream: true });
    }
    throw new Error("Cancelled");
  } finally {
    signal.removeEventListener("abort", cancel);
    reader.releaseLock();
  }
}

const emptyTracks: MediaTracks = { audio: [], subtitles: [] };
type Phase = "loading" | "ready" | "error" | "stopped" | "ended";

export function MediaDesk(props: StudioProps) {
  const i18n = useI18n();
  const t = (zh: string, en: string) => i18n.locale().startsWith("zh") ? zh : en;
  const dawn = props.dawn;
  const initial = { title: t("山间日出", "Mountain sunrise"), src: dawn, kind: "video" } as const;
  const window = canMount("Window") ? currentWindow() : undefined;
  let priorMode: "normal" | "maximized" | undefined;
  const input = signal("");
  const queue = signal<MediaItem[]>([initial]);
  const index = signal(0);
  const item = () => queue()[index()];
  const phase = signal<Phase>(dawn ? "loading" : "stopped");
  const source = signal<string>(dawn);
  const paused = signal(true);
  const muted = signal(true);
  const volume = signal(60);
  const rate = signal(1);
  const duration = signal(0);
  const playhead = signal(0);
  const buffering = signal(false);
  const loadingTime = signal(0);
  const message = signal("");
  const tracks = signal<MediaTracks>(emptyTracks);
  const audio = signal<number | undefined>(undefined);
  const captions = signal<SubtitleCue[]>([]);
  const subtitle = signal("off");
  const offset = signal(0);
  const large = signal(false);
  const chain = signal(true);
  const full = signal(window?.state()?.mode === "fullScreen");
  const caption = computed(() => subtitleAt(captions(), playhead(), offset()));
  const live = () => item().kind === "rtsp" || (item().kind === "hls" &&
    (item().live ?? (phase() !== "stopped" && phase() !== "error" && !duration())));
  const ready = () => phase() === "ready" || phase() === "ended";
  let video: VideoRef | undefined;
  let release: (() => void) | undefined;
  let requests = new AbortController();
  let captionRequest = new AbortController();
  let generation = 0;
  let captionRevision = 0;
  let started = Date.now();
  let firstPosition: number | undefined;
  let advanced = false;
  let resumeAt = 0;
  let disposed = false;
  let retryList: string | undefined;
  let pickerRequest = 0;

  function stop() {
    generation++;
    captionRevision++;
    pickerRequest++;
    captionRequest.abort();
    requests.abort();
    requests = new AbortController();
    release?.();
    release = undefined;
    source.set("");
    video = undefined;
    paused.set(true);
    buffering.set(false);
    phase.set("stopped");
    playhead.set(0);
    duration.set(0);
    tracks.set(emptyTracks);
    audio.set(undefined);
    message.set("");
    loadingTime.set(0);
  }
  cleanup(() => {
    disposed = true;
    stop();
    if (priorMode && full()) window?.setMode(priorMode);
  });

  function problem(text: string) {
    stop();
    phase.set("error");
    message.set(text);
  }
  function seek(seconds: number) {
    if (!video || live() || !ready() || !duration()) return;
    const target = Math.max(0, Math.min(duration(), seconds));
    video.seek(target);
    playhead.set(target);
    phase.set("ready");
  }
  function toggle() {
    if (!ready()) return;
    if (phase() === "ended") seek(0);
    paused.set(!paused());
  }
  function fullscreen() {
    if (!window) return;
    const mode = window.state()?.mode ?? "normal";
    if (mode !== "fullScreen") priorMode = mode;
    full.set(mode !== "fullScreen");
    window.setMode(full() ? "fullScreen" : priorMode ?? "normal");
  }
  const unsubscribe = window?.on("modeChange", state => {
    full.set(state.mode === "fullScreen");
    if (!full()) priorMode = undefined;
  });
  if (unsubscribe) cleanup(unsubscribe);
  keymap.bind({ space: toggle, "alt+left": () => seek(playhead() - 5),
    "alt+right": () => seek(playhead() + 5), "alt+enter": fullscreen,
    "alt+m": () => muted.set(!muted()) }, { when: "notEditing", overFocused: "pointer" });

  function choose(list: MediaItem[], position: number, play = false, voice?: number) {
    if (disposed || !list[position]) return;
    const switching = voice !== undefined;
    resumeAt = switching ? playhead() : 0;
    stop();
    const stamp = generation;
    retryList = undefined;
    const next = list[position];
    queue.set(list);
    index.set(position);
    phase.set("loading");
    paused.set(!play);
    playhead.set(resumeAt);
    if (!switching) {
      captions.set([]);
      subtitle.set("off");
      offset.set(0);
    }
    started = Date.now();
    firstPosition = undefined;
    advanced = false;
    const rtsp = next.kind === "rtsp";
    const localConversion = next.src.startsWith("file:") &&
      (/\.(mkv|webm|avi)$/i.test(next.src) || props.decoder?.handlesLocal?.(next));
    if (next.kind === "hls" && !("live" in next)) {
      // A URL inside an ordinary M3U has not been inspected yet. Preserve its
      // queue title while resolving redirects and checking manifest references.
      void readText(next.src, requests.signal).then(body => {
        if (stamp !== generation) return;
        const parsed = parseMediaPlaylist(body.text, body.src);
        if (parsed.kind !== "hls") throw new Error("Expected HLS");
        const resolved = { ...next, src: body.src, live: parsed.live };
        queue.set(list.map((entry, i) => i === position ? resolved : entry));
        source.set(body.src);
      }).catch(() => {
        if (stamp === generation) problem(t("无法读取 HLS 清单，请检查地址或权限。", "Cannot read HLS. Check access and retry."));
      });
    } else if (rtsp && !props.decoder) {
      problem(t("RTSP 需要独立播放器，请运行 node examples/video/launch.mjs", "RTSP needs node examples/video/launch.mjs"));
    } else if ((rtsp || localConversion) && props.decoder) {
      const dispose = props.decoder.open(next, voice, {
        ready(url, streams, selected) {
          if (stamp !== generation) return;
          tracks.set(streams);
          audio.set(selected);
          source.set(url);
        },
        failed() {
          if (stamp !== generation) return;
          problem(rtsp ? t("直播连接中断。检查网络或认证后重连。", "Stream disconnected. Check access and retry.")
            : t("转换失败。请授权本地文件并检查 FFmpeg 安装。", "Conversion failed. Grant file access and check FFmpeg."));
        },
      });
      if (stamp === generation) release = dispose;
      else dispose();
    } else source.set(next.src);
  }

  async function changeCaptions(key: string, external?: string) {
    const revision = ++captionRevision;
    captionRequest.abort();
    captionRequest = new AbortController();
    if (key === "off") {
      captions.set([]);
      subtitle.set("off");
      message.set("");
      return;
    }
    try {
      const text = external ? (await readText(external, captionRequest.signal)).text
        : await props.decoder?.captions(item(), Number(key), captionRequest.signal);
      if (revision !== captionRevision) return;
      const entries = parseSubtitles(text ?? "");
      if (!entries.length) throw new Error("Empty");
      captions.set(entries);
      subtitle.set(key);
      message.set("");
    } catch {
      if (revision === captionRevision) message.set(t("无法读取字幕，请选择 UTF-8 文本字幕。", "Select a valid UTF-8 subtitle."));
    }
  }
  async function open(raw: string) {
    if (disposed || !raw.trim()) return;
    input.set("");
    try {
      const src = mediaPath(raw);
      const path = new URL(src).pathname;
      if (/\.(ass|vtt|srt)$/i.test(path)) return changeCaptions("external", src);
      if (/\.m3u8?$/i.test(path)) {
        stop();
        retryList = src;
        queue.set([mediaItem(src)]);
        index.set(0);
        const stamp = generation;
        phase.set("loading");
        try {
          const body = await readText(src, requests.signal);
          if (stamp !== generation) return;
          const playlist = parseMediaPlaylist(body.text, body.src);
          if (!playlist.items.length) throw new Error("Empty");
          choose(playlist.items, 0);
          if (playlist.rejected) message.set(t("已跳过无效条目 ", "Skipped invalid entries ") + playlist.rejected);
        } catch {
          if (stamp === generation) problem(t("无法导入列表，请检查路径、权限和格式。", "Cannot read playlist. Check access and format."));
        }
      } else {
        const next = mediaItem(src);
        choose([next], 0, next.kind === "rtsp");
      }
    } catch { message.set(t("请输入绝对路径、HTTP(S) 或 RTSP 地址。", "Enter an absolute path, HTTP(S) or RTSP URL.")); }
  }
  async function authorize() {
    const request = ++pickerRequest;
    try {
      // Explicit selection grants only these files. Retry without losing the playlist.
      const paths = await FileDialog.openFiles();
      if (request !== pickerRequest || !paths.length) return;
      if (retryList) await open(retryList);
      else choose(queue(), index());
    } catch {
      if (request === pickerRequest) message.set(t("请拖入列表和对应的本地文件。", "Drop the playlist and its local files together."));
    }
  }
  async function pick(cues = false) {
    const request = ++pickerRequest;
    try {
      const path = await FileDialog.openFile(cues ? { filters: [{ name: "Subtitles", extensions: ["srt", "ass", "vtt"] }] } : {});
      if (request === pickerRequest && path) await open(path);
    } catch {
      if (request === pickerRequest) message.set(t("请授权文件选择或输入地址。", "Allow file selection or enter the address."));
    }
  }

  const trackLabel = (track: MediaTrack) => (track.preferred ? "★ " : "") + track.language + " · " + track.title;
  const row = { flexDirection: "row", alignItems: "center", gap: 8, flexWrap: "wrap" } as const;
  const textStyle = () => ({ ...typography.body, color: token("foreground") });
  const state = () => phase() === "error" ? t("无法播放", "Unavailable") : phase() === "loading" ? t("正在连接", "Connecting")
    : phase() === "stopped" ? t("已停止", "Stopped") : phase() === "ended" ? t("已结束", "Ended")
    : buffering() ? t("缓冲中", "Buffering") : paused() ? t("已暂停", "Paused") : t("播放中", "Playing");

  function screen() {
    const src = source();
    if (!src) return <Text style={{ color: "#ebf5ff", ...typography.title }}>{item().title}</Text>;
    const stamp = generation;
    return <Video testID="media-video" accessibilityLabel={item().title} ref={ref => { video = ref; }}
      src={src} paused={paused()} volume={volume() / 100} muted={muted()} rate={live() ? 1 : rate()}
      controls={false} progressUpdateInterval={150} style={{ width: "100%", height: "100%" }}
      onLoad={event => {
        if (stamp !== generation) return;
        loadingTime.set(Date.now() - started);
        props.onMetric?.("loaded", loadingTime(), resumeAt);
        duration.set(Number.isFinite(event.duration) ? event.duration : 0);
        phase.set("ready");
        if (resumeAt > 0) seek(resumeAt);
      }}
      onProgress={({ currentTime, duration: length }) => {
        if (stamp !== generation || !ready() || phase() === "ended") return;
        if (Number.isFinite(length) && length > 0) duration.set(length);
        if (!Number.isFinite(currentTime)) return;
        playhead.set(currentTime);
        // Require two progressing callbacks. onLoad alone is not a decoded frame.
        if (props.onMetric && !paused() && !advanced && currentTime >= resumeAt) {
          firstPosition ??= currentTime;
          if (currentTime > firstPosition) {
            advanced = true;
            props.onMetric("advanced", Date.now() - started, currentTime);
          }
        }
      }}
      onBuffer={event => {
        if (stamp !== generation || buffering() === event.isBuffering) return;
        buffering.set(event.isBuffering);
        props.onMetric?.(event.isBuffering ? "buffering" : "resumed", Date.now() - started, playhead());
      }}
      onEnd={() => {
        if (stamp !== generation) return;
        if (chain() && index() + 1 < queue().length) choose(queue(), index() + 1, true);
        else { phase.set("ended"); paused.set(true); playhead.set(duration()); }
      }}
      onError={event => {
        if (stamp !== generation) return;
        problem(event.code === "ERR_ACCESS_DENIED" ? t("访问受限，请用打开文件授权。", "Grant access with Open file.")
          : t("解码失败。检查文件或网络。本地 MKV、WebM、AVI 请运行 node examples/video/launch.mjs", "Cannot decode. For local MKV, WebM or AVI run node examples/video/launch.mjs"));
      }} />;
  }
  return <View testID="media-studio" style={{ width: "100%", gap: 12, maxWidth: full() ? 1500 : 920, alignSelf: "center" }}
    onFileDrop={e => {
      const file = e.uris.find(uri => /\.m3u8?$/i.test(uri)) || e.uris[0] || e.links[0];
      if (file) void open(file);
    }}>
    <View style={row}>
      <Button testID="media-file" label={t("打开文件", "Open file")} onPress={() => void pick()} />
      <View style={{ flex: 1, minWidth: 150 }}>
        <TextField testID="media-address" type={/[@?#]|^(?:rtsps?|https?):\/\/[^/]+:/i.test(input()) ? "password" : "text"} value={input()} onChange={input.set}
          accessibilityLabel={t("媒体地址", "Source URL")} placeholder={t("拖入文件或输入地址 · RTSP / M3U / HTTPS", "Drop a file or enter RTSP / M3U / HTTPS")}
          onSubmit={value => void open(value)} submitBehavior="submit" />
      </View>
      <Button testID="media-open" label={t("载入", "Load")} appearance="secondary" disabled={!input().trim()} onPress={() => void open(input())} />
      <Button testID="media-sample" label={t("日出样片", "Sample")} appearance="secondary" onPress={() => choose([initial], 0)} />
    </View>
    {props.samples?.length ? <View style={row}>{props.samples.map((sample, i) =>
      <Button testID={"media-sample-" + i} size="small" appearance="secondary" label={sample.label} onPress={() => void open(sample.src)} />)}</View> : null}
    <View style={{ ...row, justifyContent: "space-between" }}>
      <Text testID="media-title" style={{ ...textStyle(), fontWeight: "600" }}>{item().title}</Text>
      <Text testID="media-phase" style={textStyle()} accessibilityLiveRegion="polite">{state()}</Text>
      {loadingTime() > 0 ? <Text style={textStyle()}>{t("载入 ", "Load ") + loadingTime() + " ms"}</Text> : null}
    </View>
    <View style={{ backgroundColor: "#101925", width: "100%", aspectRatio: full() ? 16 / 9 : 2.55,
      alignItems: "center", justifyContent: "center", borderRadius: 10, overflow: "hidden" }}>
      <PlatformGate feature={canMountVideo} fallback={<Text style={{ color: "#ffffff" }}>{t("宿主缺少 media 支持", "Host lacks media support")}</Text>}
        render={() => screen} />
      {item().kind === "audio" && ready() ? <View style={{ position: "absolute", gap: 6, alignItems: "center" }}>
        <Text style={{ color: "#a7ceff", ...typography.subtitle }}>AUDIO</Text>
        <Text style={{ color: "#ffffff", ...typography.heading }}>{item().title}</Text></View> : null}
      {caption() && ready() ? <View style={{ position: "absolute", bottom: 16, maxWidth: "92%", backgroundColor: "#000000cc", padding: 6 }}>
        <Text testID="media-caption" style={{ color: "#ffffff", textAlign: "center", fontSize: large() ? 24 : 17 }}>{caption()}</Text></View> : null}
    </View>
    {message() ? <Text testID="media-notice" accessibilityLiveRegion="polite" style={textStyle()}>{message()}</Text> : null}
    <View style={row}>
      <Text testID="media-time" style={textStyle()}>{live() ? "LIVE" : clock(playhead()) + " / " + clock(duration())}</Text>
      {!live() ? <View style={{ flex: 1, minWidth: 120 }}>
        <Slider testID="media-timeline" value={playhead()} min={0} max={duration() || 1} step={0.1} showValue={false}
          disabled={!ready()} accessibilityLabel={t("播放进度", "Position")} onChange={value => { if (typeof value === "number") seek(value); }} />
      </View> : null}
      <Button testID="media-mute" size="small" appearance="secondary" label={muted() ? t("取消静音", "Unmute") : t("静音", "Mute")}
        onPress={() => muted.set(!muted())} />
      <View style={{ width: 112 }}>
        <Slider testID="media-volume" value={volume()} min={0} max={100} step={1} showValue={false}
          accessibilityLabel={t("音量", "Volume")} onChange={v => { if (typeof v === "number") volume.set(v); }} />
      </View>
    </View>
    <View style={row}>
      {phase() === "stopped" || phase() === "error" ? <Button testID="media-retry" label={t("重新连接", "Retry")} onPress={() => retryList ? void open(retryList) : choose(queue(), index(), true)} />
        : <Button testID="media-play" disabled={!ready()} label={paused() ? t("播放", "Play") : t("暂停", "Pause")} onPress={toggle} />}
      {phase() === "error" && item().src.startsWith("file:") ?
        <Button testID="media-authorize" label={t("授权本地文件", "Grant file access")} appearance="secondary" onPress={() => void authorize()} /> : null}
      <Button testID="media-stop" label={t("停止", "Stop")} disabled={phase() === "stopped"} appearance="secondary" onPress={stop} />
      {!live() ? <>
        <Button testID="media-forward" label="+5 s" disabled={!ready()} appearance="secondary" onPress={() => seek(playhead() + 5)} />
        <Select testID="media-speed" accessibilityLabel={t("倍速", "Rate")} value={String(rate())}
          items={[0.5, 1, 1.25, 1.5, 2].map(value => ({ value: String(value), title: value + "×" }))}
          onChange={value => { if (value) rate.set(Number(value)); }} />
      </> : null}
      <Button disabled={!window} testID="media-fullscreen" label={t("切换全屏", "Fullscreen")} appearance="subtle" onPress={fullscreen} />
      <Button testID="media-sidecar" label={t("外挂字幕", "Load subtitles")} appearance="secondary" onPress={() => void pick(true)} />
    </View>
    {queue().length > 1 ? <View style={row}>
      <Button testID="media-previous" appearance="secondary" label={t("上一个", "Previous")} disabled={!index()}
        onPress={() => choose(queue(), index() - 1, true)} />
      <Select testID="media-queue" value={String(index())} accessibilityLabel={t("播放列表", "Queue")}
        items={queue().map((entry, n) => ({ value: String(n), title: (n + 1) + "  " + entry.title }))}
        onChange={value => { if (value !== null) choose(queue(), Number(value), true); }} />
      <Button testID="media-next" appearance="secondary" label={t("下一个", "Next")} disabled={index() + 1 >= queue().length}
        onPress={() => choose(queue(), index() + 1, true)} />
      <Button testID="media-continuous" label={chain() ? t("连续播放", "Continuous") : t("单项播放", "Single")} appearance="subtle" onPress={() => chain.set(!chain())} />
    </View> : null}
    {tracks().audio.length ? <View style={row}>
      <Text style={textStyle()}>{t("音轨", "Audio")}</Text>
      {tracks().audio.map(track => <Button testID={"media-audio-" + track.index} size="small" label={trackLabel(track)}
        appearance={track.index === audio() ? "primary" : "secondary"} selected={track.index === audio()}
        onPress={() => { if (track.index !== audio()) choose(queue(), index(), !paused(), track.index); }} />)}
    </View> : null}
    {ready() && (tracks().subtitles.length || captions().length) ? <View style={row}>
      <Text style={textStyle()}>{t("字幕", "Subtitles")}</Text>
      {tracks().subtitles.map(track => <Button testID={"media-track-" + track.index} size="small" label={trackLabel(track)}
        appearance={String(track.index) === subtitle() ? "primary" : "secondary"}
        onPress={() => void changeCaptions(String(track.index))} />)}
      <Button testID="media-disable-captions" size="small" label={t("关字幕", "Off")} appearance="secondary" onPress={() => void changeCaptions("off")} />
      <Button testID="media-earlier" size="small" label="−0.5 s" appearance="subtle" onPress={() => offset.set(offset() - 0.5)} />
      <Text testID="media-offset" style={textStyle()}>{offset().toFixed(1) + " s"}</Text>
      <Button testID="media-later" size="small" label="+0.5 s" appearance="subtle" onPress={() => offset.set(offset() + 0.5)} />
      <Button testID="media-font-size" size="small" label={t("调字号", "Text size")} appearance="subtle" onPress={() => large.set(!large())} />
    </View> : null}
  </View>;
}
