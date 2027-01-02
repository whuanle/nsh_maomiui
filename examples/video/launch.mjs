// Local output cache only. No upload, RPC, command execution or arbitrary path API.
import { createServer } from "node:http";
import { randomUUID } from "node:crypto";
import { writeFileSync, readFileSync, mkdirSync, readdirSync, copyFileSync, mkdtempSync, rmSync, statSync, createReadStream } from "node:fs";
import { rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL, fileURLToPath } from "node:url";
import { spawn } from "node:child_process";
import { createInterface } from "node:readline";
import { makeFixtures, makeMatrix } from "./fixtures.mjs";
import { observer } from "./measure.mjs";

const dir = mkdtempSync(join(tmpdir(), "maomi-video-"));
const prefix = "/" + randomUUID() + "/";
const types = { m3u: "audio/x-mpegurl", m3u8: "application/vnd.apple.mpegurl", ts: "video/mp2t",
  mov: "video/quicktime", webm: "video/webm", avi: "video/x-msvideo", wav: "audio/wav", flac: "audio/flac",
  mp4: "video/mp4", mp3: "audio/mpeg", vtt: "text/vtt", srt: "text/plain", ass: "text/plain" };
const server = createServer((req, res) => {
  const finish = code => { res.writeHead(code); res.end(); };
  if (!req.url.startsWith(prefix)) return finish(404);
  const name = req.url.slice(prefix.length);
  if (req.method === "DELETE" && /^media-\d+-\d+$/.test(name)) {
    // The caller can retire one generated render, never a path, input file or bundled sample.
    const files = readdirSync(dir).filter(file => file.startsWith(name) &&
      /^(?:\.mp4|\.mp3|\.m3u8|-[0-9]+\.ts)(?:\.tmp)?$/.test(file.slice(name.length)));
    void Promise.all(files.map(file => rm(join(dir, file), { force: true })))
      .then(() => finish(204), () => finish(500));
    return;
  }
  if (!["GET", "HEAD"].includes(req.method)) return finish(404);
  if (!/^[a-zA-Z0-9_-]+\.[a-z0-9]+$/.test(name) || !Object.hasOwn(types, name.split(".")[1])) return finish(404);
  const path = join(dir, name);
  const info = statSync(path, { throwIfNoEntry: false });
  if (!info?.isFile()) return finish(404);
  probe?.observe(name, "http://127.0.0.1:" + server.address().port + prefix);
  const range = req.headers.range?.match(/^bytes=(\d+)-(\d*)$/);
  const start = range ? +range[1] : 0;
  const end = Math.min(info.size - 1, range?.[2] ? +range[2] : info.size - 1);
  if (end < start) return finish(416);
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
const mode = ["--fixtures", "--profile", "--formats", "--matrix", "--player", "--signals", "--signals-live", "--signals-baseline", "--signals-calibrate"].includes(args[0])
  ? args.shift().slice(2) : "";
process.on("exit", () => rmSync(dir, { recursive: true, force: true }));
copyFileSync(new URL("../../cases/media/dawn.mp4", import.meta.url), join(dir, "dawn.mp4"));
let minutes = 3;
if (mode === "profile" && args[0]?.startsWith("--minutes=")) {
  minutes = Number(args.shift().slice("--minutes=".length));
  if (!Number.isInteger(minutes) || minutes < 3 || minutes > 180) {
    throw new RangeError("Expected --minutes=3 to --minutes=180");
  }
}
const live = mode === "signals-live" || mode === "signals-baseline";
const probe = mode.startsWith("signals") ? observer(dir, mode) : undefined;
const player = mode === "player";
if (probe || mode === "matrix" || player) {
  if (args.length) throw new Error("Measurements use fixed local test inputs");
  args.push("test", "--target", "macos", "--headless", "-v");
  if (probe || player) args.push("App.tsx");
}
if (mode && !live) makeFixtures(dir, mode, minutes);
if (player) {
  copyFileSync(join(dir, "dawn.mp4"), join(dir, "片段 #1.mp4"));
  writeFileSync(join(dir, "master.m3u8"), "#EXTM3U\n#EXT-X-STREAM-INF:BANDWIDTH=2000000\nvod.m3u8\n");
}
if (mode === "profile") {
  const generated = new URL(".nsh/video-" + randomUUID() + ".test.ts", import.meta.url);
  mkdirSync(new URL(".nsh/", import.meta.url), { recursive: true });
  copyFileSync(new URL("profile.ts", import.meta.url), generated);
  process.prependListener("exit", () => {
    const renders = readdirSync(dir).filter(name => name.startsWith("media-"));
    console.log("CACHE_AT_EXIT", renders.length, renders.reduce((size, name) => size + statSync(join(dir, name)).size, 0));
    if (renders.length) process.exitCode = 1;
    rmSync(generated, { force: true });
  });
  args.unshift("test", "--target", process.platform === "win32" ? "windows" : process.platform === "darwin" ? "macos" : "linux",
    "--headless", "-v", "--fps", fileURLToPath(generated));
}
server.listen(0, "127.0.0.1", () => {
  const address = "http://127.0.0.1:" + server.address().port + prefix;
  const matrix = mode === "matrix" ? makeMatrix(dir, address) : undefined;
  if (matrix) {
    const capture = process.env.MAOMI_VIDEO_SHOTS;
    if (capture) mkdirSync(capture, { recursive: true });
    const generated = new URL(".nsh/video-" + randomUUID() + ".test.ts", import.meta.url);
    mkdirSync(new URL(".nsh/", import.meta.url), { recursive: true });
    process.prependListener("exit", () => { matrix.kill(); rmSync(generated, { force: true }); });
    const steps = readFileSync(new URL("./matrix.steps", import.meta.url), "utf8")
      .replace("__PLAYLIST__", JSON.stringify(pathToFileURL(join(dir, "mixed.m3u")).href))
      .replace("__CAPTURE__", JSON.stringify(capture ? join(capture, "video-") : ""));
    writeFileSync(generated, `import { open, test } from "nsh/test";
test("local grants, subtitles, mixed queue and rolling HLS", async () => {
  const app = await open("../App.tsx", { network: "live", width: 1040, height: 880 });
  ${steps}
}, 95000);
`);
    args.push(fileURLToPath(generated));
  }
  const cwd = new URL(player ? "../../apps/video-studio/" : ".", import.meta.url);
  const child = spawn("nsh", args.length ? args : ["run"], {
    cwd: fileURLToPath(cwd), stdio: probe ? "pipe" : player ? ["pipe", "inherit", "inherit"] : "inherit",
    env: { ...process.env, MAOMI_VIDEO_TEMP: dir, MAOMI_VIDEO_FIXTURES: mode,
      MAOMI_VIDEO_URL: address },
  });
  if (player) child.stdin.end(readFileSync(new URL("playback.steps", cwd), "utf8")
    .replace("__LOCAL__", JSON.stringify(pathToFileURL(join(dir, "片段 #1.mp4")).href))
    .replace("__ORIGIN__", JSON.stringify(address)));
  if (probe) {
    for (const input of [child.stdout, child.stderr]) createInterface({ input }).on("line", line => {
      probe.record(line);
      console.log(line);
    });
  }
  if (probe) child.stdin.end(readFileSync(new URL(live ? "measure-live.steps" : "measure.steps", import.meta.url), "utf8")
    .replace("__CAPTURE__", JSON.stringify(dir)));
  for (const signal of ["SIGINT", "SIGTERM"]) process.on(signal, () => child.kill(signal));
  child.on("error", error => { console.error(error.message); process.exit(1); });
  child.on("exit", async code => {
    if (matrix && matrix.exitCode === null && matrix.signalCode === null) {
      await new Promise(resolve => { matrix.once("exit", resolve); matrix.kill(); });
    }
    if (code === 0 && probe && !await probe.finish()) process.exit(1);
    process.exit(code ?? 1);
  });
});
