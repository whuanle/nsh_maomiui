import { mount, Scroll, token } from "nsh";
import { Window } from "maomi-ui/platform";
import process from "process";
import { MediaDesk } from "../../cases/media-desk";
import { decoder } from "./decoder";

const server = process.env.MAOMI_VIDEO_URL;
const mode = process.env.MAOMI_VIDEO_FIXTURES;
const testToken = process.env.MAOMI_VIDEO_TEST_TOKEN;
const samples = testToken ? [
  { label: "RTSP", src: "rtsp://127.0.0.1:28554/test" },
  { label: "RTSP · Auth", src: "rtsp://viewer:" + testToken + "@127.0.0.1:28554/test" },
] : mode === "formats" ? [
  ...["movie.mov", "movie.webm", "movie.avi", "audio.wav", "audio.flac"].map(name => ({ label: name, src: server + name })),
  ...["webm", "avi"].map(ext => ({ label: "FFmpeg " + ext, src: process.env.MAOMI_VIDEO_TEMP + "/movie." + ext })),
] : mode ? [
  { label: "MKV", src: process.env.MAOMI_VIDEO_TEMP + "/tracks.mkv" },
  { label: "MP3", src: server + "tone.mp3" },
  { label: "M3U", src: server + "queue.m3u" },
  { label: "HLS", src: server + "vod.m3u8" },
  { label: "WebVTT", src: server + "sidecar.vtt" },
  ...(mode === "matrix" ? [
    { label: "ASS", src: server + "sidecar.ass" },
    { label: "SRT", src: server + "zh.srt" },
    { label: "HLS Live", src: server + "live.m3u8" },
  ] : []),
  ...(mode === "profile" ? [{ label: "MP4", src: server + "long.mp4" }] : []),
] : undefined;

mount(() => <Window id="main" title="Maomi Media Desk" defaultSize={{ width: 920, height: 790 }}>
  <Scroll style={{ flex: 1, backgroundColor: token("background") }} contentStyle={{ padding: 18 }}>
    <MediaDesk dawn={server ? server + "dawn.mp4" : ""} decoder={decoder} samples={samples}
      onMetric={mode?.startsWith("signals") || mode === "matrix" || mode === "profile"
        ? (event, ms, position) => console.log("NSH_MEDIA", event, ms, position.toFixed(3)) : undefined} />
  </Scroll>
</Window>);
