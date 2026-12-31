// Local output cache only. No upload, RPC, command execution or arbitrary path API.
import { createServer } from "node:http";
import { randomUUID } from "node:crypto";
import { copyFileSync, mkdtempSync, rmSync, statSync, createReadStream } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { spawn } from "node:child_process";
import { makeFixtures } from "./fixtures.mjs";

const dir = mkdtempSync(join(tmpdir(), "maomi-video-"));
const prefix = "/" + randomUUID() + "/";
const types = { m3u: "audio/x-mpegurl", m3u8: "application/vnd.apple.mpegurl", ts: "video/mp2t",
  mp4: "video/mp4", mp3: "audio/mpeg", vtt: "text/vtt" };
const server = createServer((req, res) => {
  const reject = code => { res.writeHead(code); res.end(); };
  if (!["GET", "HEAD"].includes(req.method) || !req.url.startsWith(prefix)) return reject(404);
  const name = req.url.slice(prefix.length);
  if (!/^[a-zA-Z0-9_-]+\.(mp4|mp3|ts|vtt|m3u|m3u8)$/.test(name)) return reject(404);
  const path = join(dir, name);
  const info = statSync(path, { throwIfNoEntry: false });
  if (!info?.isFile()) return reject(404);
  const range = req.headers.range?.match(/^bytes=(\d+)-(\d*)$/);
  const start = range ? +range[1] : 0;
  const end = Math.min(info.size - 1, range?.[2] ? +range[2] : info.size - 1);
  if (end < start) return reject(416);
  res.writeHead(range ? 206 : 200, {
    "Content-Type": types[name.split(".").pop()], "Cache-Control": "no-store",
    "Content-Length": end - start + 1, "Accept-Ranges": "bytes",
    ...(range ? { "Content-Range": "bytes " + start + "-" + end + "/" + info.size } : {}),
  });
  if (req.method === "HEAD") return res.end();
  const stream = createReadStream(path, { start, end });
  res.on("close", () => stream.destroy());
  stream.on("error", () => res.destroy()).pipe(res);
});
const args = process.argv.slice(2);
const fixtures = args[0] === "--fixtures";
process.on("exit", () => rmSync(dir, { recursive: true, force: true }));
copyFileSync(new URL("../../cases/media/dawn.mp4", import.meta.url), join(dir, "dawn.mp4"));
if (fixtures) {
  args.shift();
  makeFixtures(dir);
}
server.listen(0, "127.0.0.1", () => {
  const child = spawn("nsh", args.length ? args : ["run"], {
    cwd: fileURLToPath(new URL(".", import.meta.url)), stdio: "inherit",
    env: { ...process.env, MAOMI_VIDEO_TEMP: dir, MAOMI_VIDEO_FIXTURES: fixtures ? "1" : "",
      MAOMI_VIDEO_URL: "http://127.0.0.1:" + server.address().port + prefix },
  });
  for (const signal of ["SIGINT", "SIGTERM"]) process.on(signal, () => child.kill(signal));
  child.on("error", error => { console.error(error.message); process.exit(1); });
  child.on("exit", code => process.exit(code ?? 1));
});
