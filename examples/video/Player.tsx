// Run under the existing, opt-in FFmpeg host. The ordinary Player needs no process grants.
import { mount } from "nsh";
import process from "process";
import { Player } from "../../apps/video-studio/Player";
import { decoder } from "./decoder";

const base = process.env.MAOMI_VIDEO_URL;
const samples = process.env.MAOMI_VIDEO_FIXTURES === "fixtures" ? [
  { label: "MKV", src: process.env.MAOMI_VIDEO_TEMP + "/tracks.mkv" },
  { label: "MP3", src: base + "tone.mp3" },
  { label: "M3U", src: base + "queue.m3u" },
  { label: "HLS", src: base + "vod.m3u8" },
  { label: "WebVTT", src: base + "sidecar.vtt" },
] : undefined;

mount(() => <Player dawn={base ? base + "dawn.mp4" : ""} decoder={decoder} samples={samples} />);
