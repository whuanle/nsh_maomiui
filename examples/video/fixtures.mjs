// Synthetic test patterns and two single test tones. No downloaded media.
import { execFileSync } from "node:child_process";
import { writeFileSync } from "node:fs";
import { join } from "node:path";

export function makeFixtures(dir, mode = "fixtures") {
  const write = (name, text) => writeFileSync(join(dir, name), text, { flag: "wx" });
  const run = (...args) => execFileSync("ffmpeg", ["-nostdin", "-v", "error", "-n", ...args], { cwd: dir });
  for (const [lang, label] of [["zh", "中文字幕"], ["en", "English subtitles"]]) {
    write(lang + ".srt", "1\n00:00:00,100 --> 00:00:08,000\n" + label + " 01\n\n2\n00:00:08,000 --> 00:00:16,000\n" + label + " 02\n");
  }
  write("sidecar.vtt", "WEBVTT\n\n00:00.100 --> 00:15.000\n外挂字幕 / Sidecar\n");
  run("-f", "lavfi", "-i", "testsrc2=size=640x360:rate=24:duration=16",
    "-f", "lavfi", "-i", "sine=frequency=330:duration=16", "-f", "lavfi", "-i", "sine=frequency=660:duration=16",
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
    run("-stream_loop", "11", "-i", "tracks.mkv", "-map", "0:v:0", "-map", "0:a:0", "-c", "copy",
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
