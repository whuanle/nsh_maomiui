/** Canonical absolute URL. Titles are safe for logs and labels, src is private. */
export interface MediaItem {
  src: string;
  title: string;
  kind: "audio" | "video" | "rtsp" | "hls";
  duration?: number;
  /** Known for an inspected media manifest. A master playlist may need native detection. */
  live?: boolean;
}

export interface MediaPlaylist {
  kind: "queue" | "hls";
  items: MediaItem[];
  rejected: number;
  live?: boolean;
}

export interface SubtitleCue { start: number; end: number; text: string }
export interface MediaTrack { index: number; title: string; language: string; preferred: boolean }
export interface MediaTracks { audio: MediaTrack[]; subtitles: MediaTrack[] }

/** A desktop decoder may replace a source while the host keeps control of playback. */
export interface MediaDecoder {
  /** Opt in to local formats beyond MKV, WebM and AVI. Respect file grants before reading. */
  handlesLocal?: (item: MediaItem) => boolean;
  open(item: MediaItem, audioIndex: number | undefined, events: {
    ready(src: string, tracks: MediaTracks, audioIndex?: number): void;
    failed(): void;
  }): () => void;
  captions(item: MediaItem, index: number, signal?: AbortSignal): Promise<string>;
}

export function mediaPath(input: string, base?: string): string {
  const text = input.trim();
  if (!text || /[\u0000-\u001f]/.test(text)) throw new TypeError("Invalid source");
  const fromNetwork = !!base && /^https?:/i.test(base);
  const win = /^[a-z]:[\\/]/i.test(text);
  if (fromNetwork && (win || /^file:/i.test(text) || text.includes("\\"))) {
    throw new TypeError("Remote playlists cannot open local files");
  }
  let path = text;
  if (win || (!fromNetwork && text.startsWith("/"))) {
    const absolute = (win ? "/" : "") + text.replace(/\\/g, "/");
    path = "file://" + absolute.split("/").map((s, i) => i === 1 && win ? s : encodeURIComponent(s)).join("/");
  } else if (!fromNetwork && base?.startsWith("file:") && !/^[a-z]+:/i.test(text)) {
    path = text.replace(/\\/g, "/").replace(/#/g, "%23").replace(/\?/g, "%3F");
  }
  const url = base ? new URL(path, base) : new URL(path);
  if (!["file:", "http:", "https:", "rtsp:", "rtsps:"].includes(url.protocol) ||
      (url.protocol === "file:" ? !!url.host || fromNetwork : !url.hostname)) {
    throw new TypeError("Unsupported media address");
  }
  return url.href;
}

export function mediaItem(src: string, title?: string): MediaItem {
  const url = new URL(src);
  const path = url.pathname;
  const kind = url.protocol.startsWith("rtsp") ? "rtsp" : /\.m3u8$/i.test(path) ? "hls"
    : /\.(mp3|m4a|flac|wav|ogg|aac|opus)$/i.test(path) ? "audio" : "video";
  let name = path.split("/").pop() || "Media";
  try { name = decodeURIComponent(name); } catch { /* retain encoded form */ }
  // Never reflect URL credentials, signed query parameters or raw RTSP paths.
  const unsafeLabel = (value: string) => {
    const privateText = /:\/\/|[^\s/]+:[^\s/]+@|[?&][^\s=]+=/i;
    if (privateText.test(value)) return true;
    try { return privateText.test(decodeURIComponent(value)); } catch { return false; }
  };
  const display = title && !unsafeLabel(title) ? title : kind === "rtsp" ? "RTSP" : unsafeLabel(name) ? "Media" : name;
  return { src, kind, title: display.replace(/[\u0000-\u001f]/g, " ").slice(0, 100) };
}

/** Ordinary M3U is a queue. An HLS manifest (including a master) stays a single resource. */
export function parseMediaPlaylist(text: string, source: string): MediaPlaylist {
  if (text.length > 2 * 1024 * 1024) throw new RangeError("Playlist exceeds 2 Mi characters");
  const base = mediaPath(source);
  const lines = text.replace(/^\uFEFF/, "").split(/\r?\n|\r/).map(line => line.trim());
  if (lines.some(line => /^#EXT-X-/i.test(line))) {
    if (/^https?:/i.test(base)) {
      // Native playback receives the original manifest. Reject direct local references
      // in segments, variants, keys, alternate tracks and initialization maps first.
      for (const line of lines) {
        if (!line) continue;
        if (!line.startsWith("#")) mediaPath(line, base);
        else if (/^#EXT-X-/i.test(line)) {
          const uri = /(?:^|[:,])\s*(?:SERVER-)?URI\s*=\s*(?:"([^"]*)"|([^,]*))/gi;
          let match: RegExpExecArray | null;
          while ((match = uri.exec(line))) mediaPath(match[1] ?? match[2], base);
        }
      }
    }
    const master = lines.some(line => /^#EXT-X-STREAM-INF:/i.test(line));
    const live = master ? undefined : !lines.some(line => /^#EXT-X-ENDLIST/i.test(line));
    return { kind: "hls", items: [{ ...mediaItem(base), kind: "hls", live }], rejected: 0, live };
  }
  const items: MediaItem[] = [];
  let rejected = 0;
  let info: { title: string; duration?: number } | undefined;
  for (const line of lines) {
    if (!line) continue;
    if (line.startsWith("#")) {
      const match = /^#EXTINF:\s*([+-]?[\d.]+)[^,]*,(.*)$/i.exec(line);
      if (match) {
        const seconds = Number(match[1]);
        info = { title: match[2].trim(), duration: Number.isFinite(seconds) && seconds > 0 ? seconds : undefined };
      }
      continue;
    }
    if (items.length === 1000) throw new RangeError("Playlist exceeds 1000 entries");
    try {
      const item = mediaItem(mediaPath(line, base), info?.title);
      if (info?.duration) item.duration = info.duration;
      items.push(item);
    } catch { rejected++; }
    info = undefined;
  }
  return { kind: "queue", items, rejected };
}

function seconds(value: string): number {
  const match = /^(?:(\d+):)?(\d{1,2}):(\d{2})(?:[.,](\d{1,3}))?$/.exec(value.trim());
  if (!match || +match[2] >= 60 || +match[3] >= 60) return NaN;
  return Number(match[1] ?? 0) * 3600 + +match[2] * 60 + +match[3] + Number("0." + (match[4] ?? "0"));
}

/** Read only times and plain text. No markup, ASS drawings or script execution. */
export function parseSubtitles(text: string): SubtitleCue[] {
  if (text.length > 4 * 1024 * 1024) throw new RangeError("Subtitles exceed 4 Mi characters");
  const lines = text.replace(/^\uFEFF/, "").split(/\r?\n|\r/);
  const cues: SubtitleCue[] = [];
  const add = (from: string, to: string, content: string) => {
    const start = seconds(from), end = seconds(to);
    const plain = content.replace(/<[^>]*>|\{\\[^}]*\}/g, "").replace(/\\[Nn]/g, "\n").trim();
    if (Number.isFinite(start) && Number.isFinite(end) && start < end && plain) {
      cues.push({ start, end, text: plain.slice(0, 2048) });
    }
  };
  for (let i = 0; i < lines.length; i++) {
    const text = lines[i].trim();
    if (/^Dialogue:/i.test(text)) {
      const parts = text.split(",");
      if (parts.length >= 10) add(parts[1], parts[2], parts.slice(9).join(","));
    } else {
      const time = /^(\S+)\s+-->\s+(\S+)/.exec(text);
      if (!time) continue;
      const start = ++i;
      while (i < lines.length && lines[i].trim()) i++;
      add(time[1], time[2], lines.slice(start, i).join("\n"));
    }
  }
  return cues.sort((a, b) => a.start - b.start);
}

/** Latest cue wins. Positive offset delays the subtitle, including after a backward seek. */
export function subtitleAt(cues: readonly SubtitleCue[], time: number, offset = 0): string {
  const target = time - offset;
  let low = 0, high = cues.length;
  while (low < high) {
    const mid = (low + high) >>> 1;
    if (cues[mid].start <= target) low = mid + 1;
    else high = mid;
  }
  const cue = cues[low - 1];
  return cue && target < cue.end ? cue.text : "";
}
