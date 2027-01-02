import * as css from "./media-desk.css.ts";
import { cleanup, computed, keymap, signal, Text, View } from "nsh";
import { currentWindow, FileDialog } from "nsh/desktop";
import { readFile, stat } from "fs/promises";
import { fileURLToPath } from "url";
import { Button, Select, Slider, TextField, useI18n } from "maomi-ui";
import { canMount, PlatformGate } from "maomi-ui/platform";
import {
  canMountVideo, Danmaku, formatMediaTime as clock, mediaItem, mediaPath, parseMediaPlaylist, parseSubtitles, subtitleAt, Video, VideoTimeline,
  type MediaDecoder, type MediaItem, type MediaTrack, type MediaTracks, type SubtitleCue, type VideoRef,
} from "maomi-ui-video";

/** A desktop host may need to give the video view a temporary file of its own. */
export type OpenLocal = (path: string) => Promise<{ path(): string; dispose(): void }>;

interface StudioProps {
  dawn: string;
  openLocal?: OpenLocal;
  playOnOpen?: boolean;
  decoder?: MediaDecoder;
  samples?: { label: string; src: string }[];
  onMetric?: (event: "loaded" | "advanced" | "buffering" | "resumed", elapsedMs: number, seconds: number) => void;
}

class SourceError extends Error {
  constructor(readonly reason: number | "network" | "webpage" | "invalid") { super(); }
}

async function readText(src: string, signal: AbortSignal) {
  const maxBytes = 4 * 1024 * 1024;
  if (src.startsWith("file:")) {
    const path = fileURLToPath(src);
    if ((await stat(path)).size > maxBytes) throw new RangeError("Text file too large");
    return { src, text: await readFile(path, "utf8") };
  }
  if (!/^https?:/.test(src)) throw new Error("Unsupported source");
  const response = await fetch(src, { signal }).catch(() => { throw new SourceError("network"); });
  const finalURL = response.url || src;
  const tooLarge = Number(response.headers.get("content-length")) > maxBytes;
  if (!response.ok || !/^https?:/.test(finalURL) || tooLarge || !response.body) {
    await response.body?.cancel();
    if (!response.ok) throw new SourceError(response.status);
    if (tooLarge) throw new RangeError("Text file too large");
    throw new SourceError("invalid");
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

async function readPlaylist(src: string, signal: AbortSignal) {
  const body = await readText(src, signal);
  // Expired CDN links can redirect to a landing page with HTTP 200. Never
  // resolve its markup as hundreds of relative media URLs.
  if (/^\s*</.test(body.text)) throw new SourceError("webpage");
  const list = parseMediaPlaylist(body.text, body.src);
  if (!list.items.length) throw new SourceError("invalid");
  return list;
}

const emptyTracks: MediaTracks = { audio: [], subtitles: [] };
type Phase = "loading" | "ready" | "error" | "stopped" | "ended";

/** A single decoder and request lifetime shared by the desktop player and compact Gallery layout. */
export function useMediaDesk(props: StudioProps) {
  const i18n = useI18n();
  const t = (zh: string, en: string) => i18n.locale().startsWith("zh") ? zh : en;
  const dawn = props.dawn;
  const initial = { title: t("山间日出", "Mountain sunrise"), src: dawn, kind: "video" } as const;
  const window = canMount("Window") ? currentWindow() : undefined;
  let priorMode: "normal" | "maximized" | undefined;
  const input = signal("");
  const addressType = () => /[@?#]|^(?:rtsps?|https?):\/\/[^/]+:/i.test(input()) ? "password" : "text";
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
  const resolution = signal("");
  const repeat = signal(false);
  const playhead = signal(0);
  const buffering = signal(false);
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
  const ready = () => phase() === "ready" || phase() === "ended";
  const live = () => item().kind === "rtsp" || (item().kind === "hls" && (item().live ?? (ready() && !duration())));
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
    resolution.set("");
    tracks.set(emptyTracks);
    audio.set(undefined);
    message.set("");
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
  function playlistProblem(error: unknown, src: string) {
    const reason = error instanceof SourceError ? error.reason : undefined;
    if (reason === "webpage") return problem(t("链接打开的是网页，请使用指向播放列表的直链。", "This link opens a web page. Use a direct playlist URL."));
    if (reason === "network") return problem(t("无法连接播放列表服务器，请检查网络和地址。", "Cannot reach the playlist server. Check the network and URL."));
    if (typeof reason === "number") return problem(t("无法获取播放列表，服务器返回 HTTP ", "Playlist request failed with HTTP ") + reason);
    if (reason === "invalid") return problem(t("播放列表为空或格式无效。", "The playlist is empty or invalid."));
    if (error instanceof RangeError) return problem(t("播放列表过大或条目过多。", "The playlist is too large or contains too many entries."));
    if (src.startsWith("file:")) return problem(t("无法读取本地播放列表，请重新选择文件。", "Select the local playlist again to grant access."));
    problem(t("无法读取 HLS 清单，请检查地址或权限。", "Cannot read HLS. Check access and retry."));
  }
  const canSeek = () => ready() && !live() && duration() > 0;
  function seek(seconds: number) {
    if (!video || !canSeek() || !Number.isFinite(seconds)) return;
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
      void readPlaylist(next.src, requests.signal).then(parsed => {
        if (stamp !== generation) return;
        if (parsed.kind !== "hls") throw new SourceError("invalid");
        const resolved = { ...next, src: parsed.items[0].src, live: parsed.live };
        queue.set(list.map((entry, i) => i === position ? resolved : entry));
        source.set(resolved.src);
      }).catch(error => {
        if (stamp === generation) playlistProblem(error, next.src);
      });
    } else if (rtsp && !props.decoder) {
      problem(t("当前播放器不支持 RTSP，请改用 HTTP 或 HTTPS 地址。", "RTSP is unavailable here. Try an HTTP or HTTPS address."));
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
            : t("转换失败。请重新选择文件，或换用其他格式。", "Conversion failed. Select the file again or try another format."));
        },
      });
      if (stamp === generation) release = dispose;
      else dispose();
    } else if (next.src.startsWith("file:") && props.openLocal) {
      void props.openLocal(fileURLToPath(next.src)).then(file => {
        if (stamp !== generation) return file.dispose();
        release = () => file.dispose();
        source.set(mediaPath(file.path()));
      }).catch(error => {
        if (stamp !== generation) return;
        problem(error?.code === "ERR_ACCESS_DENIED"
          ? t("请用「打开文件」选择视频，或将它拖入播放器。", "Select the file or drop it into the player to grant access.")
          : t("无法准备本地文件，请检查文件是否存在及剩余磁盘空间。", "Check that the file exists and there is enough disk space."));
      });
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
          const playlist = await readPlaylist(src, requests.signal);
          if (stamp !== generation) return;
          choose(playlist.items, 0, props.playOnOpen);
          if (playlist.rejected) message.set(t("已跳过无效条目 ", "Skipped invalid entries ") + playlist.rejected);
        } catch (error) {
          if (stamp === generation) playlistProblem(error, src);
        }
      } else {
        const next = mediaItem(src);
        choose([next], 0, next.kind === "rtsp" || props.playOnOpen);
      }
    } catch { message.set(t("请选择本地文件或输入有效的播放地址。", "Choose a local file or enter a valid media URL.")); }
  }
  async function authorize() {
    const request = ++pickerRequest;
    try {
      // Explicit selection grants only these files. Retry without losing the playlist.
      const paths = await FileDialog.openFiles();
      if (request !== pickerRequest || !paths.length) return;
      if (retryList) await open(retryList);
      else choose(queue(), index(), props.playOnOpen);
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

  const state = () => phase() === "error" ? t("无法播放", "Unavailable") : phase() === "loading" ? t("正在连接", "Connecting")
    : phase() === "stopped" ? t("已停止", "Stopped") : phase() === "ended" ? t("已结束", "Ended")
    : buffering() ? t("缓冲中", "Buffering") : paused() ? t("已暂停", "Paused") : t("播放中", "Playing");

  function screen() {
    const src = source();
    if (!src) {
      if (phase() === "error") return <Text testID="media-notice" accessibilityLiveRegion="polite" style={css.title}>{message()}</Text>;
      return <Text style={css.title}>{phase() !== "loading" ? item().title
        : item().src.startsWith("file:") ? t("正在打开文件…", "Opening file…") : t("正在连接…", "Connecting…")}</Text>;
    }
    const stamp = generation;
    return <Video testID="media-video" accessibilityLabel={item().title} ref={ref => { video = ref; }}
      src={src} paused={paused()} volume={volume() / 100} muted={muted()} rate={live() ? 1 : rate()}
      controls={false} repeat={repeat() && !live()} progressUpdateInterval={150} style={css.mediaVideo}
      onLoad={event => {
        if (stamp !== generation) return;
        props.onMetric?.("loaded", Date.now() - started, resumeAt);
        duration.set(Number.isFinite(event.duration) && event.duration > 0 ? event.duration : 0);
        resolution.set(event.size?.height > 0 ? event.size.height + "p" : "");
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
        if (repeat() && !live()) playhead.set(0);
        else if (chain() && index() + 1 < queue().length) choose(queue(), index() + 1, true);
        else { phase.set("ended"); paused.set(true); playhead.set(duration()); }
      }}
      onError={event => {
        if (stamp !== generation) return;
        if (item().src.startsWith("file:")) {
          problem(event.code === "ERR_ACCESS_DENIED" ? t("访问受限，请用打开文件授权。", "Grant access with Open file.")
            : t("系统无法解码此文件，请尝试 H.264 MP4 或 FFmpeg 模式。", "Cannot decode this file. Try an H.264 MP4 or FFmpeg mode."));
        } else if (item().kind === "hls") {
          problem(t("已读取 HLS 清单，但无法播放。请检查分片访问权限和系统解码支持。", "HLS playlist loaded. Check segment access and codec support."));
        } else problem(t("无法播放，请检查媒体直链和网络连接。", "Check the direct media URL and your connection."));
      }} />;
  }
  function drop(uris: string[], links: string[]) {
    const file = uris.find(uri => /\.m3u8?$/i.test(uri)) || uris[0] || links[0];
    if (file) void open(file);
  }
  const retry = () => retryList ? void open(retryList) : choose(queue(), index(), true);
  const sample = () => choose([initial], 0);
  const picture = () => <PlatformGate feature={canMountVideo}
    fallback={<Text style={css.overlayText}>{t("此设备暂不支持媒体播放。", "Media playback is unavailable on this device.")}</Text>}
    render={() => screen} />;
  return { t, input, addressType, queue, index, item, state, phase, live, ready, paused, muted, volume, rate, repeat,
    duration, playhead, resolution, buffering, message, tracks, audio, captions, subtitle, offset, large, chain, full, caption,
    window, picture, hasSource: () => !!source(), stop, canSeek, seek, toggle, fullscreen, choose, changeCaptions, open, authorize, pick, drop, retry, sample };
}

export type Playback = ReturnType<typeof useMediaDesk>;

export function MediaDesk(props: StudioProps) {
  const player = useMediaDesk(props);
  const { t, input, item, state, phase, live, ready, paused, muted, volume, rate, duration, playhead, message,
    large, full, caption, window, stop, seek, toggle, fullscreen, open, authorize, pick, retry, sample } = player;
  const bullets = signal(false);
  const row = css.row;
  const textStyle = () => css.textStyle();
  const inlineSamples = (props.samples?.length ?? 0) <= 2;
  const sampleButtons = () => props.samples?.map((sample, i) =>
    <Button testID={"media-sample-" + i} size={inlineSamples ? "medium" : "small"} appearance="secondary"
      label={sample.label} onPress={() => void open(sample.src)} />);
  return <View testID="media-studio" style={{ ...css.mediaStudio, maxWidth: full() ? 1500 : 920 }}
    onFileDrop={e => player.drop(e.uris, e.links)}>
    <View style={row}>
      <Button testID="media-file" label={t("打开文件", "Open file")} onPress={() => void pick()} />
      <View style={css.address}>
        <TextField testID="media-address" type={player.addressType()} value={input()} onChange={input.set}
          accessibilityLabel={t("媒体地址", "Source URL")} placeholder={props.decoder
            ? t("拖入文件或输入地址 · RTSP / M3U / HTTPS", "Drop a file or enter RTSP / M3U / HTTPS")
            : t("拖入文件、播放列表或输入播放地址", "Drop a file or playlist, or enter a media URL")}
          onSubmit={value => void open(value)} submitBehavior="submit" />
      </View>
      <Button testID="media-open" label={t("载入", "Load")} appearance="secondary" disabled={!input().trim()} onPress={() => void open(input())} />
      <Button testID="media-sample" label={t("日出样片", "Sample")} appearance="secondary" onPress={sample} />
      {inlineSamples ? sampleButtons() : null}
    </View>
    {!inlineSamples ? <View style={row}>{sampleButtons()}</View> : null}
    <View style={{ ...row, ...css.header }}>
      <Text testID="media-title" style={{ ...textStyle(), ...css.semibold }}>{item().title}</Text>
      <Text testID="media-phase" style={textStyle()} accessibilityLiveRegion="polite">{state()}</Text>
    </View>
    <View style={{ ...css.player, aspectRatio: full() ? 16 / 9 : 2.55 }}>
      {player.picture()}
      {bullets() && item().src === props.dawn && ready() ? <Danmaku position={playhead()} items={[{ time: 0, text: t("山间日出", "Mountain sunrise") },
        { time: 2, text: t("天空开始变亮", "The sky brightens"), color: "#86f4d6" }]} /> : null}
      {item().kind === "audio" && ready() ? <View style={css.overlay}>
        <Text style={css.subtitle}>AUDIO</Text>
        <Text style={css.heading}>{item().title}</Text></View> : null}
      {caption() && ready() ? <View style={css.captions}>
        <Text testID="media-caption" style={{ ...css.mediaCaption, fontSize: large() ? 24 : 17 }}>{caption()}</Text></View> : null}
    </View>
    {message() && phase() !== "error" ? <Text testID="media-notice" accessibilityLiveRegion="polite" style={textStyle()}>{message()}</Text> : null}
    <View style={row}>
      <Text testID="media-time" style={textStyle()}>{live() ? "LIVE" : clock(playhead()) + " / " + clock(duration())}</Text>
      {!live() ? <View style={css.timeline}>
        <VideoTimeline testID="media-timeline" position={playhead()} duration={duration()} disabled={!ready()} onSeek={seek} />
      </View> : null}
      <Button testID="media-mute" size="small" appearance="secondary" label={muted() ? t("取消静音", "Unmute") : t("静音", "Mute")}
        onPress={() => muted.set(!muted())} />
      <View style={css.volume}>
        <Slider testID="media-volume" value={volume()} min={0} max={100} step={1} showValue={false}
          accessibilityLabel={t("音量", "Volume")} onChange={v => { if (typeof v === "number") volume.set(v); }} />
      </View>
    </View>
    <View style={row}>
      {phase() === "stopped" || phase() === "error" ? <Button testID="media-retry" label={t("重新连接", "Retry")} onPress={retry} />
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
      {item().src === props.dawn ? <Button testID="media-bullets" label={bullets() ? t("关闭弹幕", "Hide comments") : t("示例弹幕", "Show comments")}
        appearance="subtle" onPress={() => bullets.set(!bullets())} /> : null}
    </View>
    <MediaOptions player={player} />
  </View>;
}

/** Queue, FFmpeg tracks and sidecar controls shared by both player layouts. */
export function MediaOptions(props: { player: Playback }) {
  const { t, queue, index, choose, chain, tracks, audio, paused, ready, captions, subtitle, changeCaptions, offset, large } = props.player;
  const trackLabel = (track: MediaTrack) => (track.preferred ? "★ " : "") + track.language + " · " + track.title;
  const row = css.row;
  const textStyle = () => css.textStyle();
  return <>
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
  </>;
}
