// A temporary test file lets us request a specific reducedMotion setting with
// nsh/test.open without adding multi-minute runs to the default test suite.
import { spawnSync } from "node:child_process";
import { closeSync, mkdirSync, mkdtempSync, openSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
process.chdir(fileURLToPath(new URL("../", import.meta.url)));
const target = process.env.NSH_TARGET ?? ({ darwin: "macos", linux: "linux", win32: "windows" })[process.platform];
const args = process.argv.slice(2);
const cases = [1, 36, 720].flatMap(count => ["static", "motion"].map(mode => ({ count, mode, id: count + "-" + mode })));
const comparisons = [
  { count: 36, mode: "rest", id: "36-rest" },
  { count: -180, mode: "static", id: "180-eager" },
  { count: 180, mode: "static", id: "180-virtual" },
];
const selected = args.length ? [...cases, ...comparisons].filter(test => args.includes(test.id)) : cases;
if (!selected.length) throw Error("Select 1-static, 1-motion, 36-static, 36-motion, 720-static, 720-motion, 36-rest, 180-eager or 180-virtual");
const percentile = (values, q) => [...values].sort((a, b) => a - b)[Math.ceil(q * values.length) - 1] ?? null;
const median = values => percentile(values, 0.5);
function profile(raw, id) {
  const samples = [], events = [], presses = [], quiet = [];
  let reading = false, idle = false;
  for (const line of raw.split("\n")) {
    if (line.includes("BENCH_BEGIN")) reading = true;
    if (line.includes("BENCH_END")) reading = false;
    if (line.includes("BENCH_IDLE")) idle = true;
    const match = line.match(/fps (\d+)\/\d+ frame ([\d.]+)\/.* commits (\d+) .* cpu (\d+)% .* mem ([\d.]+) MB .* nodes (\d+) /);
    if (match && (reading || idle)) (idle ? quiet : samples).push(match.slice(1).map(Number));
    const press = line.match(/BENCH_PRESS (\d+)/);
    const event = line.match(/BENCH_EVENT (\d+) (\d+) (\d+)/);
    if (press) presses.push(Number(press[1]));
    if (event) events.push(event.slice(1).map(Number));
  }
  if (events.length !== 8 || presses.length !== 8 || samples.length < 2 || quiet.length < 2)
    throw Error("Insufficient benchmark observations for " + id);
  if (id === "36-motion" && !raw.includes("BENCH_BEGIN 36-motion 36 playing 36"))
    throw Error("This display did not fit all 36 cards at once. Use a larger display or reduce display scaling.");
  const elapsed = samples.reduce((n, row) => n + row[0], 0);
  return {
    id, seconds: samples.length,
    frames: elapsed,
    frameMs: elapsed ? Number((samples.reduce((n, row) => n + row[0] * row[1], 0) / elapsed).toFixed(2)) : null,
    cpuMedianPercent: median(samples.map(row => row[3])),
    memoryMedianMB: median(samples.map(row => row[4])),
    maxNodes: Math.max(...samples.map(row => row[5])),
    driverWaitMedianMs: median(events.map(([t], i) => t - presses[i])),
    handlerFrameMedianMs: median(events.map(([, t, next]) => next - t)),
    downFrameMedianMs: median(events.map(([down, , next]) => next - down)),
    downFrameMaxMs: Math.max(...events.map(([down, , next]) => next - down)),
    idleFrames: quiet.map(row => row[0]), idleCommits: quiet.map(row => row[2]),
  };
}
const restTest = `import { expect, open, test } from "nsh/test";
test("leave the stopped grid mounted and repeatedly unmount it", async () => {
  const app = await open("../../cases/desktop-studio-case.tsx", {
    width: 1920, height: 950, reducedMotion: false,
  });
  await app.press("紧凑密度");
  await app.press("id:desktop-tab-2");
  await app.waitFor("id:play-orbit");
  await app.press("慢放");
  await app.press("id:effect-play");
  expect(app.count("演示中")).toBe(36);
  expect(app.layout("id:effect-calendar")?.clipped).toBe(false);
  await app.wait(4900);
  expect(app.count("演示中")).toBe(0);
  expect(app.count("重播")).toBe(36);
  console.log("BENCH_REST");
  await app.wait(3200);
  console.log("BENCH_CYCLE");
  for (let i = 0; i < 6; i++) {
    await app.press("id:desktop-tab-0");
    expect(app.count("重播")).toBe(0);
    await app.wait(1200);
    await app.press("id:desktop-tab-2");
    await app.waitFor("id:play-orbit");
    expect(app.count("演示中")).toBe(0);
  }
  await app.press("id:desktop-tab-0");
  console.log("BENCH_DROP");
  // Include the final tab layout, then observe several full one-second quiet periods.
  await app.wait(5500);
}, 90000);
`;
function atRest(raw, id) {
  const quiet = section => {
    const marks = [...section.matchAll(/fps (\d+)\/\d+ frame .*? commits (\d+) /g)];
    if (marks.length < 2 || marks.slice(-2).some(([, frames, commits]) => +frames || +commits))
      throw Error("The desktop gallery did not settle. Check .nsh/desktop-" + id + ".log");
    return marks.map(([, frames, commits]) => ({frames: +frames, commits: +commits}));
  };
  return {
    id, mounted: quiet(raw.split("BENCH_REST")[1].split("BENCH_CYCLE")[0]),
    dropped: quiet(raw.split("BENCH_DROP")[1]),
  };
}
mkdirSync(".nsh", { recursive: true });
const directory = mkdtempSync(".nsh/desktop-profile-");
try {
  for (const { count, mode, id } of selected) {
    const test = directory + "/probe.test.tsx";
    writeFileSync(test, mode === "rest" ? restTest : `import { open, test } from "nsh/test";
test("${id}", async () => {
  const app = await open("../../bench/desktop-wall.tsx", {
    width: ${count === 36 ? 1920 : 1040}, height: ${count === 36 ? 950 : 780}, reducedMotion: ${mode === "static"}
  });
  await app.press("id:bench-${count}");
  await app.wait(1400);
  console.log("BENCH_BEGIN", "${id}", app.count("重播"), "playing", app.count("演示中"), app.window("main").state()?.contentBounds);
  for (let step = 0; step < 8; step++) {
    if (${Math.abs(count)} >= 180) await app.scroll("id:bench-list", 900);
    console.log("BENCH_PRESS", Date.now());
    await app.press("id:bench-probe");
    await app.wait(440);
  }
  console.log("BENCH_END", app.count("重播"), "playing", app.count("演示中"));
  await app.press("id:bench-0");
  await app.waitFor("Idle");
  await app.wait(1200);
  console.log("BENCH_IDLE");
  await app.wait(2250);
}, 150000);
`);
    const path = ".nsh/desktop-" + id + ".log";
    const output = openSync(path, "w");
    const run = spawnSync("nsh", ["test", "--target", target, "--headless", "--fps", "-v", test], {
      stdio: ["ignore", output, output], timeout: 170000,
    });
    closeSync(output);
    if (run.error) throw run.error;
    const raw = readFileSync(path, "utf8");
    for (const line of raw.split("\n")) if (/BENCH_(BEGIN|END|THEME)/.test(line)) console.error(line);
    if (run.status !== 0) throw Error(raw.slice(-1400));
    console.log(JSON.stringify(mode === "rest" ? atRest(raw, id) : profile(raw, id)));
  }
} finally {
  rmSync(directory, { recursive: true, force: true });
}
