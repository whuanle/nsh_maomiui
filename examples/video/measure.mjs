// Opt-in observer for the generated fixtures only. Never open arbitrary user URLs.
import { execFileSync, spawn } from "node:child_process";
import { copyFileSync, mkdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { createInterface } from "node:readline";
import { fileURLToPath } from "node:url";

export function observer(dir, mode) {
  const live = mode === "signals-live" || mode === "signals-baseline";
  const startupSegments = mode === "signals-baseline" ? 3 : 2;
  const lag = mode === "signals-calibrate" ? "125" : "0";
  if (process.platform !== "darwin") throw new Error("FrameProbe requires macOS 15+ and the Swift toolchain");
  const binary = join(dir, "FrameProbe");
  const target = process.arch === "arm64" ? "arm64" : "x86_64";
  execFileSync("xcrun", ["swiftc", "-O", "-target", target + "-apple-macos15.0",
    fileURLToPath(new URL("./FrameProbe.swift", import.meta.url)), "-o", binary], { stdio: "inherit" });

  // Avoid charging macOS's first launch validation of a freshly built binary to the media.
  execFileSync(binary, ["--warm-up"]);
  const expected = live ? [0] : [330, 660];
  const runs = new Map();
  const captures = [];
  const requirePixels = process.env.MAOMI_VIDEO_REQUIRE_PIXELS === "1";
  const readers = new Set();
  process.on("exit", () => { for (const reader of readers) reader.kill(); });
  return {
    observe(name, address) {
      if (runs.has(name) || !/^media-\d+-\d+\.(mp4|m3u8)$/.test(name)) return;
      if (live !== name.endsWith(".m3u8")) return;
      if (live && readFileSync(join(dir, name), "utf8").split("#EXTINF:").length <= startupSegments) return;
      const hz = expected[runs.size];
      if (hz === undefined) throw new Error("Unexpected measurement source");
      const reader = spawn(binary, [address + name, String(hz), lag], { stdio: ["ignore", "pipe", "inherit"] });
      let observed = false;
      createInterface({ input: reader.stdout }).on("line", line => {
        if (!line.startsWith("FRAME_PROBE ")) return;
        const result = JSON.parse(line.slice("FRAME_PROBE ".length));
        console.log("FRAME_PROBE", JSON.stringify(result));
        observed = result.expectedHz === hz;
      });
      readers.add(reader);
      runs.set(name, new Promise(resolve => {
        reader.on("error", () => resolve(false));
        reader.on("close", code => {
          readers.delete(reader);
          resolve(code === 0 && observed);
        });
      }));
    },
    record(line) {
      const match = /NSH_CAPTURE (\d+) (\d+) (\d+) ([\d.]+) ([\d.]+) (\d+)/.exec(line);
      if (match) captures.push(match.slice(1).map(Number));
    },
    async finish() {
      // Measure the NSH content snapshot separately. The capture could have
      // occurred anywhere inside the API call, so report bounds, not a point.
      let seen = false, readable = 0;
      for (const [i, begin, end, height, y, start] of captures) {
        const file = join(dir, "frame-" + i + ".png");
        const destination = process.env.MAOMI_VIDEO_SHOTS;
        if (destination) {
          mkdirSync(destination, { recursive: true });
          copyFileSync(file, join(destination, (live ? "video-clock-" : "video-frame-") + i + ".png"));
        }
        const pixels = execFileSync("ffmpeg", ["-nostdin", "-v", "error", "-i", file, "-vf", "scale=920:800",
          "-pix_fmt", "gray", "-f", "rawvideo", "pipe:1"]);
        const width = height * (320 / 180);
        const sample = column => pixels[Math.floor(y + height / 2) * 920 + Math.floor((920 - width) / 2 + column * width)];
        const first = () => {
          if (!seen) console.log("NSH_FIRST_CONFIRMED", JSON.stringify({ frame: i, upperMs: end - start }));
          seen = true;
          readable++;
        };
        if (!live) {
          if ([..."10110010"].every((bit, n) => {
            const value = sample((152 + 48 * n) / 640);
            return bit === "1" ? value > 220 : value < 35;
          })) first();
          continue;
        }
        let stamp = 0;
        for (let bit = 0; bit < 48; bit++) {
          if (sample((bit * 6 + 3) / 320) > 128) stamp += 2 ** bit;
        }
        if (begin - stamp < 0 || end - stamp >= 60000) {
          console.log("NSH_SNAPSHOT no readable watermark", i);
          continue;
        }
        first();
        console.log("NSH_SNAPSHOT", JSON.stringify({ frame: i, lowerMs: begin - stamp, upperMs: end - stamp }));
      }
      if (!seen) console.log("NSH_FIRST_UNAVAILABLE no video layer in content snapshot");
      const completed = await Promise.all(runs.values());
      return (!requirePixels || readable === 3) && completed.length === expected.length && completed.every(Boolean);
    },
  };
}

// A grayscale 48-bit millisecond clock, sampled just before writing each raw frame.
// Encode a fresh timestamp per frame even if the producer or RTSP server is slow.
export function publishClock(cwd) {
  const width = 320, height = 180, fps = 24;
  const publisher = spawn("ffmpeg", ["-nostdin", "-v", "error",
    "-f", "rawvideo", "-pix_fmt", "gray", "-s:v", width + "x" + height, "-r", String(fps), "-i", "pipe:0",
    "-f", "lavfi", "-i", "sine=frequency=330:sample_rate=48000", "-shortest",
    "-c:v", "libx264", "-pix_fmt", "yuv420p", "-g", String(fps), "-preset", "veryfast", "-tune", "zerolatency",
    "-c:a", "aac", "-f", "rtsp", "-rtsp_transport", "tcp", "rtsp://127.0.0.1:28554/test"],
    { cwd, stdio: ["pipe", "ignore", "inherit"] });
  const begin = performance.now();
  let frame = 0, timer;
  function write() {
    if (publisher.exitCode !== null || publisher.stdin.destroyed) return;
    const pixels = Buffer.alloc(width * height, 80);
    const stamp = Date.now();
    for (let bit = 0; bit < 48; bit++) {
      const color = Math.floor(stamp / 2 ** bit) % 2 ? 255 : 0;
      for (let y = 0; y < height; y++) pixels.fill(color, width * y + 6 * bit, width * y + 6 * bit + 6);
    }
    const schedule = () => { timer = setTimeout(write, Math.max(0, begin + (++frame * 1000) / fps - performance.now())); };
    if (publisher.stdin.write(pixels)) schedule();
    else publisher.stdin.once("drain", schedule);
  }
  publisher.stdin.on("error", () => clearTimeout(timer));
  publisher.on("exit", () => clearTimeout(timer));
  write();
  return publisher;
}
