// One new NSH process for each condition. No overlay or window stays open.
import { spawnSync } from "node:child_process";
import { closeSync, mkdirSync, mkdtempSync, openSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

process.chdir(fileURLToPath(new URL("../", import.meta.url)));
const target = process.env.NSH_TARGET ?? ({ darwin: "macos", linux: "linux", win32: "windows" })[process.platform];
const jobs = ["drag", "cards", "dialogs", "list", "windows"].flatMap(scenario =>
  ["plain", "frosted", "lens", "adaptive"].map(finish => ({ scenario, finish, id: scenario + "-" + finish })));
const selected = process.argv.slice(2);
if (selected.some(id => !jobs.some(job => job.id === id))) throw Error("Expected one or more of " + jobs.map(j => j.id).join(", "));
function median(values) {
  const data = values.filter(Number.isFinite).sort((a, b) => a - b);
  if (!data.length) return null;
  const i = Math.floor(data.length / 2);
  return data.length % 2 ? data[i] : Number(((data[i] + data[i - 1]) / 2).toFixed(2));
}
function summarize(raw, id) {
  if (raw.includes("GLASS_SKIP")) return { target, id, skipped: "single-window host" };
  const begin = raw.match(/GLASS_BEGIN (\w+)/);
  const end = raw.match(/GLASS_END (\d+)/);
  const raf = raw.match(/GLASS_RAF (\d+) (\d+) (\d+)/);
  if (!begin || !end || !raf) throw Error("Missing measurements for " + id);
  const samples = raw.slice(begin.index, end.index).split("\n").filter(line => /fps \d+\/\d+ frame /.test(line));
  const values = pattern => samples.map(line => Number(line.match(pattern)?.[1]));
  const frames = values(/fps (\d+)\//);
  const ms = values(/ frame ([\d.]+)\//);
  const count = frames.reduce((sum, value) => sum + value, 0);
  return {
    target, id, actual: begin[1], elapsedMs: Number(end[1]), samples: samples.length,
    callbacks: Number(raf[1]), nextMedianMs: Number(raf[2]), nextP95Ms: Number(raf[3]),
    frames: samples.length ? count : null,
    frameMs: count ? Number((ms.reduce((sum, value, i) => sum + value * frames[i], 0) / count).toFixed(2)) : null,
    cpuPercent: median(values(/ cpu (\d+)%/)), gpuPercent: median(values(/ gpu (\d+)%/)),
    memoryMB: median(values(/ mem ([\d.]+) MB/)),
  };
}
mkdirSync(".nsh", { recursive: true });
const dir = mkdtempSync(".nsh/glass-run-");
try {
  for (const { id, scenario, finish } of jobs) {
    if (selected.length ? !selected.includes(id) : finish === "adaptive") continue;
    const screenshot = process.env.GLASS_CAPTURE && resolve(process.env.GLASS_CAPTURE, "glass-" + target + "-" + id + ".png");
    if (screenshot) mkdirSync(resolve(process.env.GLASS_CAPTURE), { recursive: true });
    const test = dir + "/profile.test.tsx";
    writeFileSync(dir + "/scene.tsx", 'import { mount } from "nsh";\nimport { GlassBench } from "../../bench/glass-scene";\n' +
      'mount(() => <GlassBench finish="' + finish + '" scenario="' + scenario + '" />);\n');
    writeFileSync(test, 'import { test } from "nsh/test";\nimport { measure } from "../../bench/glass-driver";\n' +
      'test("' + id + '", () => measure("./scene.tsx", "' + finish + '", "' + scenario + '", ' + JSON.stringify(screenshot) + '), 90000);\n');
    const path = ".nsh/glass-final-" + target + "-" + id + ".log";
    const output = openSync(path, "w");
    const browser = target === "web" && process.env.NSH_BROWSER ? ["--browser", process.env.NSH_BROWSER] : [];
    const run = spawnSync("nsh", ["test", "--target", target, "--headless", ...(target === "web" ? [] : ["--fps"]), "-v", ...browser, test],
      { stdio: ["ignore", output, output], timeout: 115000 });
    closeSync(output);
    if (run.error) throw run.error;
    const raw = readFileSync(path, "utf8");
    if (run.status !== 0) throw Error(path + "\n" + raw.slice(-1400));
    console.log(JSON.stringify(summarize(raw, id)));
  }
} finally {
  rmSync(dir, { recursive: true, force: true });
}
