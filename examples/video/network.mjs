// Isolated HTTP origin. This test never contacts an external media provider.
import { execFileSync, spawn } from "node:child_process";
import { once } from "node:events";
import { createServer } from "node:http";
import { fileURLToPath } from "node:url";
import { randomUUID } from "node:crypto";

const tone = execFileSync("ffmpeg", ["-nostdin", "-v", "error", "-f", "lavfi", "-i",
  "sine=frequency=330:duration=12", "-c:a", "libmp3lame", "-f", "mp3", "pipe:1"]);
const root = "/" + randomUUID() + "/";
let interrupted = 0, played = 0, late = 0;
const server = createServer((req, res) => {
  if (req.method !== "GET" && req.method !== "HEAD" || !req.url.startsWith(root)) {
    res.writeHead(404).end();
    return;
  }
  const route = req.url.slice(root.length);
  if (route === "entry.m3u") {
    res.writeHead(302, { Location: root + "collection/list.m3u" }).end();
  } else if (route === "collection/list.m3u") {
    res.writeHead(200, { "Content-Type": "audio/x-mpegurl" });
    const data = Buffer.from("#EXTM3U\n#EXTINF:12,回环音轨\ntone.mp3\n../blocked.m3u8\nfile:///unavailable.mp3\n");
    const cut = data.indexOf(Buffer.from("音")) + 1;
    res.write(data.subarray(0, cut));
    setTimeout(() => res.end(data.subarray(cut)), 75);
  } else if (route === "blocked.m3u8") {
    res.end("#EXTM3U\n#EXT-X-TARGETDURATION:2\nfile:///unavailable.ts\n");
  } else if (route === "slow.m3u") {
    res.writeHead(200, { "Content-Type": "audio/x-mpegurl" });
    res.write("#EXTM3U\n");
    const timer = setTimeout(() => {
      late++;
      res.end("#EXTINF:12,Stale entry\ncollection/tone.mp3\n");
    }, 6500);
    res.on("close", () => {
      clearTimeout(timer);
      if (!res.writableEnded) interrupted++;
    });
  } else if (route === "collection/tone.mp3") {
    played++;
    const range = req.headers.range?.match(/^bytes=(\d+)-(\d*)$/);
    const first = range ? Number(range[1]) : 0;
    const last = range?.[2] ? Math.min(tone.length - 1, Number(range[2])) : tone.length - 1;
    if (first > last) return res.writeHead(416).end();
    res.writeHead(range ? 206 : 200, {
      "Content-Type": "audio/mpeg", "Content-Length": last - first + 1, "Accept-Ranges": "bytes",
      ...(range ? { "Content-Range": "bytes " + first + "-" + last + "/" + tone.length } : {}),
    });
    res.end(req.method === "HEAD" ? undefined : tone.subarray(first, last + 1));
  } else if (route === "stopped.m3u") {
    if (interrupted !== 2) return res.writeHead(409).end();
    res.end("#EXTM3U\n#EXTINF:12,Released\ncollection/tone.mp3\n");
  } else res.writeHead(404).end();
});
server.listen(0, "127.0.0.1");
await once(server, "listening");
const origin = "http://127.0.0.1:" + server.address().port + root;
const host = spawn(process.execPath, ["launch.mjs", "test", "--target", "macos", "--headless", "App.tsx"], {
  cwd: fileURLToPath(new URL(".", import.meta.url)), stdio: ["pipe", "inherit", "inherit"],
});
for (const signal of ["SIGINT", "SIGTERM"]) process.on(signal, () => host.kill(signal));
host.stdin.end(`
await app.setViewport(920,800)
const drop = item => app.dropFiles("id:media-studio", [${JSON.stringify(origin)} + item])
await drop("slow.m3u")
await app.waitFor("正在连接")
await app.wait(350)
await drop("entry.m3u")
await app.waitFor("回环音轨")
await app.waitFor("AUDIO")
await app.press("id:media-play")
await app.waitFor("播放中")
await app.waitUntil(() => app.texts("id:media-time")[0].startsWith("0:01"))
await app.press("id:media-next")
await app.waitFor("id:media-retry")
if (app.shows("id:media-video") || !app.shows("无法读取 HLS 清单，请检查地址或权限。")) throw Error("Bad HLS reached native player")
await drop("slow.m3u")
await app.waitFor("正在连接")
await app.wait(350)
await app.press("id:media-stop")
await app.waitFor("已停止")
await app.wait(500)
await drop("stopped.m3u")
await app.waitFor("Released")
await app.waitFor("AUDIO")
await app.press("id:media-stop")
if (app.shows("Stale entry")) throw Error("Stale response replaced the active source")
`);
const [code] = await once(host, "close");
server.close();
server.closeAllConnections();
console.log("HTTP_SOURCE", JSON.stringify({ interrupted, played, late }));
if (code || interrupted !== 2 || played === 0 || late) process.exitCode = 1;
