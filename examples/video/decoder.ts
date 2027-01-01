import process from "process";
import { fileURLToPath } from "url";
import { stat } from "fs/promises";
import type { MediaDecoder, MediaItem, MediaTrack, MediaTracks } from "maomi-ui-video";

const folder = process.env.MAOMI_VIDEO_TEMP;
const base = process.env.MAOMI_VIDEO_URL;
let serial = 0;
type Stream = { index: number; codec_type: string; codec_name: string;
  disposition?: { default?: number }; tags?: { language?: string; title?: string } };

const playable = /\.(mkv|webm|avi|mp4|mov|m4v|mp3|m4a|ogg|aac|opus|flac|wav)$/i;
async function localPath(item: MediaItem) {
  const path = fileURLToPath(item.src);
  if (!playable.test(path)) throw new TypeError("Unsupported local media");
  // FFmpeg is an external process. Check the NSH file grant first, including
  // for paths resolved from local playlists. Only launcher fixtures are exempt.
  const normalized = path.replace(/\\/g, "/");
  const generated = folder && ["tracks.mkv", "movie.webm", "movie.avi"].some(name =>
    normalized === folder.replace(/\\/g, "/") + "/" + name);
  if (!generated && !(await stat(path)).isFile()) throw new TypeError("Expected an authorized file");
  return path;
}

// Do not let the file demuxer autodetect a playlist masquerading as media.
const localInput = ["-protocol_whitelist", "file", "-format_whitelist",
  "matroska,webm,avi,mov,mp4,m4a,3gp,3g2,mj2,mp3,ogg,aac,flac,wav"];

function capture(tool: "ffprobe" | "ffmpeg", args: string[], timeoutMs: number, signal?: AbortSignal) {
  return new Promise<string>((resolve, reject) => {
    if (signal?.aborted) return reject(new Error("Cancelled"));
    const proc = process.spawn(tool, args, { timeoutMs });
    const kill = () => proc.kill();
    signal?.addEventListener("abort", kill);
    let output = "", overflow = false;
    proc.on("stdout", chunk => {
      if (overflow || signal?.aborted) return;
      output += chunk;
      if (output.length > 4 * 1024 * 1024) { overflow = true; kill(); }
    });
    proc.on("exit", result => {
      signal?.removeEventListener("abort", kill);
      proc.dispose();
      if (signal?.aborted || overflow || result.code !== 0) reject(new Error("Media inspection stopped"));
      else resolve(output);
    });
  });
}

async function scan(path: string, signal: AbortSignal) {
  const json = await capture("ffprobe", ["-v", "error", ...localInput,
    "-show_entries", "stream=index,codec_name,codec_type:stream_tags=language,title:stream_disposition=default",
    "-of", "json", path], 10000, signal);
  const streams: Stream[] = JSON.parse(json).streams;
  const pick = (type: string): MediaTrack[] => streams.filter(s => s.codec_type === type).map(s => ({
    index: s.index, language: (s.tags?.language || "und").slice(0, 16),
    title: (s.tags?.title || s.codec_name).slice(0, 45), preferred: s.disposition?.default === 1,
  }));
  return { audio: pick("audio"), subtitles: pick("subtitle"),
    aac: streams.filter(s => s.codec_type === "audio" && s.codec_name === "aac").map(s => s.index),
    copy: streams.find(s => s.codec_type === "video")?.codec_name === "h264" };
}

/** Explicitly enabled by the local demo launcher. No credentials are included in errors. */
export const decoder: MediaDecoder | undefined = folder && base ? {
  handlesLocal: item => playable.test(item.src),
  open(item, audioIndex, events) {
    let closed = false;
    const lifetime = new AbortController();
    let child: ReturnType<typeof process.spawn> | undefined;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const name = "media-" + Date.now() + "-" + (++serial);
    const live = item.kind === "rtsp";
    const mp3 = !live && /\.mp3$/i.test(item.src);
    const output = name + (live ? ".m3u8" : mp3 ? ".mp3" : ".mp4");
    // The launcher owns the cache directory. Release this output only after its last writer exits.
    function releaseFiles() {
      void fetch(base + name, { method: "DELETE" }).catch(() => {
        // The launcher also removes the entire private directory on shutdown.
      });
    }
    function close() {
      if (closed) return;
      closed = true;
      lifetime.abort();
      if (timer !== undefined) clearTimeout(timer);
      if (child) child.kill();
      else releaseFiles();
    }
    function fail() {
      if (closed) return;
      close();
      events.failed();
    }
    async function prepare() {
      let tracks: MediaTracks = { audio: [], subtitles: [] };
      const args = ["-nostdin", "-v", "error", "-n"];
      if (live) {
        args.push("-rtsp_transport", "tcp", "-timeout", "6000000", "-i", item.src,
          "-map", "0:v:0", "-map", "0:a:0?", "-c:v", "libx264", "-preset", "veryfast",
          "-tune", "zerolatency", "-force_key_frames", "expr:gte(t,n_forced*1)", "-pix_fmt", "yuv420p",
          "-c:a", "aac", "-f", "hls", "-hls_time", "1", "-hls_list_size", "6",
          "-hls_flags", "delete_segments+temp_file+omit_endlist", "-hls_segment_filename", folder + "/" + name + "-%06d.ts");
      } else {
        const path = await localPath(item);
        if (closed) return;
        const info = await scan(path, lifetime.signal);
        if (closed) return;
        tracks = info;
        const selected = info.audio.find(track => track.index === audioIndex)
          ?? info.audio.find(track => track.preferred) ?? info.audio[0];
        audioIndex = selected?.index;
        args.push(...localInput, "-i", path);
        if (item.kind !== "audio") args.push("-map", "0:v:0", "-c:v", ...(info.copy ? ["copy"] : ["libx264", "-preset", "veryfast", "-pix_fmt", "yuv420p"]));
        if (selected) args.push("-map", "0:" + selected.index, "-c:a", mp3 || info.aac.includes(selected.index) ? "copy" : "aac");
        if (!mp3) args.push("-movflags", "+faststart");
      }
      const proc = process.spawn("ffmpeg", [...args, folder + "/" + output]);
      child = proc;
      proc.on("exit", result => {
        child = undefined;
        proc.dispose();
        if (closed) return releaseFiles();
        if (result.code !== 0 || live) fail();
        else events.ready(base + output, tracks, audioIndex);
      });
      if (!live) return;
      // A third segment cost an extra second of latency on a local live source.
      // Keep it available only for the scripted before/after measurement.
      const startupSegments = process.env.MAOMI_VIDEO_FIXTURES === "signals-baseline" ? 3 : 2;
      const deadline = Date.now() + 18000;
      async function poll() {
        if (closed) return;
        if (Date.now() > deadline) return fail();
        try {
          const response = await fetch(base + output, { signal: lifetime.signal });
          if (response.ok && (await response.text()).split("#EXTINF:").length > startupSegments) {
            if (!closed) events.ready(base + output, tracks);
            return;
          }
        } catch { /* Encoder has not published a complete manifest yet. */ }
        if (!closed) timer = setTimeout(() => void poll(), 300);
      }
      await poll();
    }
    void prepare().catch(fail);
    return close;
  },
  async captions(item, index, signal) {
    if (!Number.isSafeInteger(index) || index < 0) throw new RangeError("Invalid track");
    return capture("ffmpeg", ["-nostdin", "-v", "error", ...localInput,
      "-i", await localPath(item), "-map", "0:" + index, "-f", "srt", "pipe:1"], 15000, signal);
  },
} : undefined;
