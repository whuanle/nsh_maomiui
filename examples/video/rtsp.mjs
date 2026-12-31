// Exercise local RTSP interruption without disconnecting the computer.
import { spawn } from "node:child_process";
import { once } from "node:events";
import { fileURLToPath } from "node:url";
import { readFileSync } from "node:fs";
import { setTimeout as sleep } from "node:timers/promises";

const cwd = fileURLToPath(new URL(".", import.meta.url));
const server = spawn("mediamtx", ["rtsp-local.yml"], { cwd, stdio: "inherit" });
let publisher, player;
function publish() {
  return spawn("ffmpeg", ["-nostdin", "-v", "error", "-re", "-f", "lavfi", "-i",
    "testsrc2=size=640x360:rate=24", "-c:v", "libx264", "-g", "24", "-preset", "veryfast",
    "-tune", "zerolatency", "-f", "rtsp", "-rtsp_transport", "tcp", "rtsp://127.0.0.1:28554/test"],
    { cwd, stdio: "inherit" });
}
function stop() {
  player?.kill();
  publisher?.kill();
  server.kill();
}
process.on("exit", stop);
process.on("SIGINT", () => process.exit(130));
try {
  await sleep(900);
  if (server.exitCode !== null) throw new Error("Check MediaMTX 1.23 and local port 28554");
  publisher = publish();
  await sleep(1200);
  if (publisher.exitCode !== null) throw new Error("Cannot publish test pattern");
  player = spawn(process.execPath, ["launch.mjs", "test", "--target", "macos", "--headless",
    "-v", "--fps", "App.tsx"], { cwd });
  player.stdin.end(readFileSync(new URL("./rtsp.steps", import.meta.url)));
  let interrupted = false;
  function observe(data) {
    process.stdout.write(data);
    if (interrupted || !data.toString().includes("STREAM_READY")) return;
    interrupted = true;
    publisher.once("exit", () => {
      if (player.exitCode === null) publisher = publish();
    });
    publisher.kill();
  }
  player.stdout.on("data", observe);
  player.stderr.on("data", observe);
  const [code] = await once(player, "exit");
  process.exitCode = code === 0 && interrupted ? 0 : 1;
} finally {
  stop();
}
