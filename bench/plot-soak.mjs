// Node is only the driver. The samples and the 32 chart surfaces run in NSH.
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

process.chdir(fileURLToPath(new URL("../", import.meta.url)));
const target = { darwin: "macos", win32: "windows", linux: "linux" }[process.platform];
const seconds = Number(process.argv[2] ?? 180);
if (!Number.isInteger(seconds) || seconds < 30 || seconds > 86400) throw Error("Choose 30–86400 seconds");
mkdirSync(".nsh", { recursive: true });
const dir = mkdtempSync(".nsh/plot-");
try {
  const file = dir + "/history.test.tsx";
  writeFileSync(file, `
    import { open, test } from "nsh/test";
    test("32 channels remain active after repeated buffer wraps", async () => {
      const app = await open("../../bench/plot-wall.tsx", { width: 1120, height: 830 });
      await app.press("id:run-32");
      await app.wait(${seconds * 1000});
      await app.press("id:run-0");
      await app.waitFor("Idle");
      await app.wait(2000);
    }, ${(seconds + 60) * 1000});
  `);
  const result = spawnSync("nsh", ["test", "--target", target, "--headless", "--fps", "-v", file],
    { encoding: "utf8", timeout: (seconds + 90) * 1000, maxBuffer: 128 * 1024 * 1024 });
  if (result.error) throw result.error;
  const raw = result.stdout + result.stderr;
  const log = ".nsh/plot-soak-" + target + ".log";
  writeFileSync(log, raw);
  if (result.status) throw Error(log + "\n" + raw.slice(-1000));
  const samples = [...raw.matchAll(/Wall 32 samples (\d+) p95 ms ([\d.]+)/g)].map(m => ({ points: +m[1], ms: +m[2] }));
  const memory = [...raw.matchAll(/mem ([\d.]+) MB/g)].map(m => +m[1]);
  if (samples.length < 2 || samples.at(-1).points <= samples[0].points) throw Error("No sustained frames in " + log);
  const median = list => list.sort((a, b) => a - b)[Math.floor(list.length / 2)] ?? null;
  console.log(JSON.stringify({ target, seconds, log, samples, memorySamples: memory.length,
    firstAfterWarmupMB: median(memory.slice(10, 20)), lastActiveMB: median(memory.slice(-13, -3)),
    peakMB: memory.length ? Math.max(...memory) : null, afterStopMB: memory.at(-1) ?? null }, null, 2));
} finally {
  rmSync(dir, { recursive: true, force: true });
}
