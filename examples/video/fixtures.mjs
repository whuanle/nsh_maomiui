// Synthetic test patterns and two single test tones. No downloaded media.
import { execFileSync, spawn } from "node:child_process";
import { writeFileSync } from "node:fs";
import { join } from "node:path";

export function makeFixtures(dir, mode = "fixtures", minutes = 3) {
  const write = (name, text) => writeFileSync(join(dir, name), text, { flag: "wx" });
  const run = (...args) => execFileSync("ffmpeg", ["-nostdin", "-v", "error", "-n", ...args], { cwd: dir });
  for (const [lang, label] of [["zh", "中文字幕"], ["en", "English subtitles"]]) {
    write(lang + ".srt", "1\n00:00:00,100 --> 00:00:08,000\n" + label + " 01\n\n2\n00:00:08,000 --> 00:00:16,000\n" + label + " 02\n");
  }
  write("sidecar.vtt", "WEBVTT\n\n00:00.100 --> 00:15.000\n外挂字幕 / Sidecar\n");
  const gate = mode === "signals-calibrate" ? "between(mod(t,1),0.125,0.25)" : "lt(mod(t,1),0.125)";
  const pulse = hz => mode.startsWith("signals")
    ? "aevalsrc='if(" + gate + ",0.125*sin(2*PI*" + hz + "*t),0)':s=48000:d=16"
    : "sine=frequency=" + hz + ":duration=16";
  const flash = mode.startsWith("signals")
    ? ",drawbox=x=0:y=0:w=80:h=80:color=black:t=fill,drawbox=x=0:y=0:w=80:h=80:color=white:t=fill:enable='lt(mod(t,1),0.125)'" +
      "10110010".split("").map((bit, i) => ",drawbox=x=" + (128 + i * 48) +
        ":y=154:w=48:h=52:color=" + (bit === "1" ? "white" : "black") + ":t=fill").join("")
    : "";
  run("-f", "lavfi", "-i", "testsrc2=size=640x360:rate=24:duration=16" + flash,
    "-f", "lavfi", "-i", pulse(330), "-f", "lavfi", "-i", pulse(660),
    "-i", "zh.srt", "-i", "en.srt", "-map", "0:v", "-map", "1:a", "-map", "2:a", "-map", "3:s", "-map", "4:s",
    "-c:v", "libx264", "-preset", "veryfast", "-g", "24", "-c:a", "aac", "-c:s", "srt",
    "-metadata:s:a:0", "language=eng", "-metadata:s:a:0", "title=Low · 330 Hz",
    "-metadata:s:a:1", "language=zho", "-metadata:s:a:1", "title=High · 660 Hz",
    "-metadata:s:s:0", "language=zho", "-metadata:s:s:1", "language=eng",
    "-disposition:a:0", "default", "-disposition:s:0", "default", "tracks.mkv");
  run("-i", "tracks.mkv", "-map", "0:a:1", "-c:a", "libmp3lame", "tone.mp3");
  run("-i", "tracks.mkv", "-map", "0:v:0", "-map", "0:a:0", "-c", "copy",
    "-hls_time", "2", "-hls_playlist_type", "vod", "vod.m3u8");
  if (mode === "profile") {
    // Stream copy keeps the endurance clip inexpensive to generate.
    run("-stream_loop", String(Math.ceil((minutes * 60 + 12) / 16) - 1), "-i", "tracks.mkv",
      "-t", String(minutes * 60 + 12), "-map", "0:v:0", "-map", "0:a:0", "-c", "copy",
      "-movflags", "+faststart", "long.mp4");
  }
  if (mode === "formats") {
    const video = ["-i", "tracks.mkv", "-t", "5", "-map", "0:v:0", "-map", "0:a:0"];
    run(...video, "-c", "copy", "movie.mov");
    run(...video, "-c:v", "libvpx", "-deadline", "realtime", "-c:a", "libopus", "movie.webm");
    run(...video, "-c:v", "mpeg4", "-c:a", "libmp3lame", "movie.avi");
    run("-i", "tracks.mkv", "-t", "5", "-map", "0:a:0", "-c:a", "pcm_s16le", "audio.wav");
    run("-i", "tracks.mkv", "-t", "5", "-map", "0:a:0", "-c:a", "flac", "audio.flac");
  }
  write("queue.m3u", "#EXTM3U\n#EXTINF:16,Test tone\ntone.mp3\n#EXTINF:-1,Missing\nmissing.mp4\n#EXTINF:16,VOD\nvod.m3u8\n");
}


// The mixed list is dropped as a file, so relative entries resolve on disk.
// The live manifest is separately served over HTTP and refreshed by FFmpeg.
export function makeMatrix(dir, address) {
  writeFileSync(join(dir, "sidecar.ass"),
    "[Events]\nDialogue: 0,0:00:00.00,0:00:16.00,Default,,0,0,0,,{\\i1}ASS 样式 / Chinese\n", { flag: "wx" });
  writeFileSync(join(dir, "mixed.m3u"), [
    "#EXTM3U", "#EXTINF:16,Local tone", "tone.mp3",
    "#EXTINF:6,Remote dawn", address + "dawn.mp4",
    "#EXTINF:-1,Missing", address + "missing.mp4",
    "#EXTINF:16,VOD", address + "vod.m3u8",
  ].join("\n"), { flag: "wx" });
  return spawn("ffmpeg", ["-nostdin", "-v", "error", "-re", "-stream_loop", "-1", "-i", "tracks.mkv",
    "-map", "0:v:0", "-map", "0:a:0", "-c", "copy", "-hls_time", "1", "-hls_list_size", "6",
    "-hls_flags", "delete_segments+temp_file+omit_endlist", "live.m3u8"], { cwd: dir, stdio: "inherit" });
}
