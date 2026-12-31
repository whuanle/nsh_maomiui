import { expect, open, test } from "nsh/test";
import { mediaItem, mediaPath, parseMediaPlaylist, parseSubtitles, subtitleAt } from "maomi-ui-video";

test("M3U keeps relative, absolute and network sources, metadata and order", () => {
  const queue = parseMediaPlaylist("\uFEFF#EXTM3U\r\n#EXTINF:123.5,My, Song\r\n../track one.mp3\r\n/opt/片段.mkv\nhttps://example.test/z\n",
    "/tmp/example/index.m3u");
  expect(queue.kind).toBe("queue");
  expect(queue.items.map(i => i.title)).toEqual(["My, Song", "片段.mkv", "z"]);
  expect(queue.items[0].src).toBe("file:///tmp/track%20one.mp3");
  expect(queue.items[0].kind).toBe("audio");
  expect(queue.items[0].duration).toBe(123.5);
  expect(mediaPath("C:\\clips\\part #1.mp4")).toBe("file:///C:/clips/part%20%231.mp4");
  expect(mediaPath("..\\video 2.mp4", "file:///C:/clips/list.m3u")).toBe("file:///C:/video%202.mp4");
});

test("remote lists cannot target disk and private URLs stay out of labels", () => {
  const source = "https://media.test/library/list.m3u";
  const queue = parseMediaPlaylist("file:///tmp/a\nC:\\a.mp3\njavascript:alert(1)\n/local/file.mp4\n../x.mp3?token=secret", source);
  expect(queue.rejected).toBe(3);
  expect(queue.items[0].src).toBe("https://media.test/local/file.mp4");
  expect(queue.items[1].title).toBe("x.mp3");
  expect(mediaItem("rtsp://demo" + ":test" + "@camera.test/private?key=x").title).toBe("RTSP");
});

test("HLS manifests stay intact and VOD has an end marker", () => {
  const playlist = parseMediaPlaylist("#EXTM3U\n#EXT-X-TARGETDURATION:2\n#EXTINF:2,\nfragment.ts\n#EXT-X-ENDLIST", "https://media.test/vod.m3u8");
  expect(playlist.kind).toBe("hls");
  expect(playlist.live).toBe(false);
  expect(playlist.items.length).toBe(1);
  expect(playlist.items[0].src).toBe("https://media.test/vod.m3u8");
  const live = parseMediaPlaylist("#EXT-X-MEDIA-SEQUENCE:32\nfragment.ts", "https://media.test/live.m3u8");
  expect(live.live).toBe(true);
});

test("plain text cues handle Chinese, ASS commas, VTT settings, offsets and backward seeks", () => {
  const cues = parseSubtitles("1\n00:00:02,000 --> 00:00:03,000\n<b>第二</b>\n\n2\n00:00:00,100 --> 00:00:01,200\n第一\n字幕\n");
  expect(subtitleAt(cues, 2.5)).toBe("第二");
  expect(subtitleAt(cues, 0.2)).toBe("第一\n字幕");
  expect(subtitleAt(cues, 1.2)).toBe("");
  expect(subtitleAt(cues, 2.1, 0.5)).toBe("");
  expect(subtitleAt(cues, 1.5, -0.5)).toBe("第二");
  expect(parseSubtitles("WEBVTT\n\n00:01.100 --> 00:01.800 align:start\nExample")[0].text).toBe("Example");
  expect(parseSubtitles("Dialogue: 0,0:00:00.25,0:00:04.00,Default,,0,0,0,,{\\i1}Time, now\\N时间")[0].text).toBe("Time, now\n时间");
  expect(parseSubtitles("a --> b\nbroken")).toEqual([]);
});

test("media studio stops, rejects unsupported RTSP, and recovers without exposing the entered address", async () => {
  const app = await open("../cases/video-studio-case.tsx", { platform: "windows", width: 920, height: 760 });
  if (!app.shows("id:media-video")) {
    expect(app.shows("text:/media 支持|media support/")).toBe(true);
    return;
  }
  await app.press("id:media-stop");
  expect(app.shows("id:media-video")).toBe(false);
  await app.type("id:media-address", "rtsp://localhost/test");
  await app.press("id:media-open");
  await app.waitFor("id:media-notice");
  expect(app.value("id:media-address")).toBe("");
  expect(app.shows("id:media-timeline")).toBe(false);
  await app.press("id:media-sample");
  await app.waitFor("id:media-video");
});
