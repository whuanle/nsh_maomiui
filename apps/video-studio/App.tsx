import { mount } from "nsh";
import { PlaybackFiles } from "app/playback";
import dawn from "./dawn.mp4";
import logo from "./icon.svg?url";
import { Player } from "./Player";

// Only contact the sample hosts when the user selects one.
const samples = [
  { label: "在线 HLS", src: "https://devstreaming-cdn.apple.com/videos/streaming/examples/bipbop_adv_example_hevc/master.m3u8" },
  { label: "在线 MP4", src: "https://developer.mozilla.org/shared-assets/videos/flower.mp4" },
];

mount(() => <Player logo={logo} dawn={dawn} samples={samples} openLocal={path => PlaybackFiles.open(path)} />);
