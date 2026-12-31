import { mount, Scroll, token } from "nsh";
import { Window } from "maomi-ui/platform";
import process from "process";
import { MediaDesk } from "../../cases/media-desk";
import { decoder } from "./decoder";

const server = process.env.MAOMI_VIDEO_URL;
const samples = process.env.MAOMI_VIDEO_FIXTURES === "1" ? [
  { label: "MKV", src: process.env.MAOMI_VIDEO_TEMP + "/tracks.mkv" },
  { label: "MP3", src: server + "tone.mp3" },
  { label: "M3U", src: server + "queue.m3u" },
  { label: "HLS", src: server + "vod.m3u8" },
  { label: "WebVTT", src: server + "sidecar.vtt" },
] : undefined;

mount(() => <Window id="main" title="Maomi Media Desk" defaultSize={{ width: 920, height: 790 }}>
  <Scroll style={{ flex: 1, backgroundColor: token("background") }} contentStyle={{ padding: 18 }}>
    <MediaDesk dawn={server ? server + "dawn.mp4" : ""} decoder={decoder} samples={samples} />
  </Scroll>
</Window>);
