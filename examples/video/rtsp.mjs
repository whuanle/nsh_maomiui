// Exercise local RTSP interruption without disconnecting the computer.
import { execFileSync, spawn } from "node:child_process";
import { once } from "node:events";
import { createInterface } from "node:readline";
import { fileURLToPath } from "node:url";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { randomUUID } from "node:crypto";
import { setTimeout as sleep } from "node:timers/promises";
import { publishClock } from "./measure.mjs";

const cwd = fileURLToPath(new URL(".", import.meta.url));
const release = process.argv.includes("--release");
const signals = process.argv.includes("--signals");
const baseline = process.argv.includes("--baseline");
if (baseline && !signals) throw new Error("Use --baseline with --signals");
if (release && signals) throw new Error("Run release and signal measurements separately");
let exposed = false;
function log(line) {
  if ((token && line.includes(token)) || /rtsp:\/\/[^/\s]*@/i.test(line)) {
    exposed = true;
    console.error("Private RTSP log line suppressed.");
  } else console.log(line);
}
const directory = mkdtempSync(join(tmpdir(), "maomi-rtsp-"));
const token = release ? randomUUID() : "";
let config = readFileSync(join(cwd, "rtsp-local.yml"), "utf8");
if (release) {
  config += `
authInternalUsers:
  - user: any
    ips: ["127.0.0.1"]
    permissions:
      - action: publish
        path: test
  - user: viewer
    pass: ${token}
    ips: ["127.0.0.1"]
    permissions:
      - action: read
        path: test
`;
}
writeFileSync(join(directory, "test.yml"), config, { mode: 0o600 });
const server = spawn("mediamtx", ["test.yml"], { cwd: directory });
for (const input of [server.stdout, server.stderr]) createInterface({ input }).on("line", log);
const connections = [];
function sample(stage) {
  const sockets = execFileSync("lsof", ["-nP", "-a", "-p", String(server.pid), "-iTCP:28554", "-sTCP:ESTABLISHED", "-Fn"],
    { encoding: "utf8" }).split("\n").filter(line => line.startsWith("n")).length;
  console.log("CONNECTIONS", stage, sockets);
  connections.push(sockets);
}
let publisher, player;
function publish() {
  if (signals) return publishClock(cwd);
  return spawn("ffmpeg", ["-nostdin", "-v", "error", "-re", "-f", "lavfi", "-i",
    "testsrc2=size=640x360:rate=24", "-f", "lavfi", "-i", "sine=frequency=330:sample_rate=48000", "-c:a", "aac", "-c:v", "libx264", "-g", "24", "-preset", "veryfast",
    "-tune", "zerolatency", "-f", "rtsp", "-rtsp_transport", "tcp", "rtsp://127.0.0.1:28554/test"],
    { cwd, stdio: "inherit" });
}
function stop() {
  player?.kill();
  publisher?.kill();
  server.kill();
  rmSync(directory, { recursive: true, force: true });
}
process.on("exit", stop);
process.on("SIGINT", () => process.exit(130));
process.on("SIGTERM", () => process.exit(143));
try {
  await sleep(900);
  if (server.exitCode !== null) throw new Error("Check MediaMTX 1.23 and local port 28554");
  publisher = publish();
  await sleep(1200);
  if (publisher.exitCode !== null) throw new Error("Cannot publish test pattern");
  player = spawn(process.execPath, signals ? ["launch.mjs", baseline ? "--signals-baseline" : "--signals-live"] : ["launch.mjs", "test", "--target", "macos", "--headless",
    "-v", ...(release ? [] : ["--fps"]), "App.tsx"], { cwd, env: { ...process.env, MAOMI_VIDEO_TEST_TOKEN: token } });
  if (!signals) player.stdin.end(readFileSync(new URL(release ? "./rtsp-release.steps" : "./rtsp.steps", import.meta.url)));
  let interrupted = false;
  function observe(data) {
    log(data);
    if (release) {
      for (const stage of data.match(/READER_ACTIVE|SOURCE_REPLACED|READER_STOPPED/g) || []) sample(stage);
      return;
    }
    if (interrupted || !data.includes("STREAM_READY")) return;
    interrupted = true;
    publisher.once("exit", () => {
      if (player.exitCode === null) publisher = publish();
    });
    publisher.kill();
  }
  for (const input of [player.stdout, player.stderr]) createInterface({ input }).on("line", observe);
  const [code] = await once(player, "close");
  if (release) {
    await sleep(800);
    sample("WINDOW_CLOSED");
    process.exitCode = code === 0 && !exposed && connections.join(",") === "2,1,2,1,2,1" ? 0 : 1;
  } else process.exitCode = code === 0 && (signals || interrupted) && !exposed ? 0 : 1;
} finally {
  // Let FFmpeg send its RTSP teardown before shutting down the server.
  if (publisher && publisher.exitCode === null && publisher.signalCode === null) {
    const closed = once(publisher, "exit");
    publisher.kill();
    await Promise.race([closed, sleep(2000, undefined, { ref: false })]);
  }
  stop();
}
