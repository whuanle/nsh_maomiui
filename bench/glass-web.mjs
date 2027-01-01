// Pack once, run a fresh Chromium page per case, and sample the compositor's
// process separately from the renderer. See docs/glass-performance.md.
import { strict as assert } from "node:assert";
import { createRequire } from "node:module";
import { createReadStream, mkdirSync, mkdtempSync, rmSync, statSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { execFile, spawnSync } from "node:child_process";
import { extname, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const { chromium } = createRequire(import.meta.url)("playwright-core");
process.chdir(fileURLToPath(new URL("../", import.meta.url)));
const jobs = ["drag", "dialogs", "list", "cards"].flatMap(scenario => ["plain", "frosted", "lens"]
  .map(finish => ({ scenario, finish, id: scenario + "-" + finish })));
const ids = process.argv.slice(2);
for (const id of ids) assert(jobs.some(job => job.id === id), "Unknown scene " + id);
const round = n => Math.round(n * 100) / 100;
const quantile = (sorted, q) => round(sorted[Math.ceil(sorted.length * q) - 1]);
const mib = bytes => round(bytes / 1048576);
const types = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript",
  ".css": "text/css", ".wasm": "application/wasm", ".json": "application/json", ".jpg": "image/jpeg" };
mkdirSync(".nsh", { recursive: true });
const dir = mkdtempSync(".nsh/glass-web-");
const root = resolve(dir, "dist", "GlassBench");
const server = createServer((req, res) => {
  const path = resolve(root, "." + (req.url === "/" ? "/index.html" : req.url.split("?")[0]));
  if (!path.startsWith(root + sep) || !statSync(path, { throwIfNoEntry: false })?.isFile()) {
    res.writeHead(404).end();
    return;
  }
  res.setHeader("Content-Type", types[extname(path)] ?? "application/octet-stream");
  createReadStream(path).pipe(res);
});

async function readProcess(session) {
  const { processInfo } = await session.send("SystemInfo.getProcessInfo");
  const gpu = processInfo.filter(p => p.type.toLowerCase() === "gpu");
  const pids = gpu.map(p => p.id);
  let rss = null;
  if (pids.length && process.platform !== "win32") {
    const read = spawnSync("ps", ["-o", "rss=", "-p", pids.join(",")], { encoding: "utf8" });
    if (!read.status && read.stdout.trim()) rss = mib(read.stdout.trim().split(/\s+/).reduce((n, v) => n + Number(v) * 1024, 0));
  }
  return { rss, cpu: gpu.length ? gpu.reduce((n, p) => n + p.cpuTime, 0) : null, pids: pids.join() };
}

async function run(browser, session, origin, { id, scenario, finish }) {
  const page = await browser.newPage({ viewport: { width: 1024, height: 720 } });
  page.setDefaultTimeout(12000);
  const errors = [];
  const device = [];
  let polling;
  let busy = false;
  page.on("pageerror", error => errors.push(error.message));
  const item = key => page.getByTestId(key).first();
  const box = async key => {
    await item(key).waitFor();
    const r = await item(key).boundingBox();
    assert(r, key);
    return [r.x + r.width / 2, r.y + r.height / 2];
  };
  const click = async key => { await page.mouse.click(...await box(key)); };
  try {
    await page.goto(origin);
    await click(id);
    await page.locator('[data-testid^="main-"]').first().waitFor();
    const actual = finish === "lens" && await item("main-frosted").count() ? "frosted" : finish;
    await item("main-" + actual).waitFor();
    await page.waitForTimeout(900);
    const cdp = await page.context().newCDPSession(page);
    await cdp.send("Performance.enable");
    const before = await readProcess(session);
    await page.evaluate(() => {
      const gaps = [];
      let prev;
      function tick(t) {
        if (prev !== undefined) gaps.push(t - prev);
        prev = t;
        handle = requestAnimationFrame(tick);
      }
      let handle = requestAnimationFrame(tick);
      window.stopCadence = () => { cancelAnimationFrame(handle); return gaps; };
    });
    // The device counter includes the entire Mac. Do not report it as
    // GPU time for this tab. Never collect unrelated registry properties.
    if (process.platform === "darwin") polling = setInterval(() => {
      if (busy) return;
      busy = true;
      execFile("ioreg", ["-r", "-c", "IOAccelerator", "-d", "1"], (error, data) => {
        busy = false;
        if (error) return;
        const values = [...data.matchAll(/"Device Utilization %"\s*=\s*(\d+)/g)].map(m => Number(m[1]));
        if (values.length) device.push(Math.max(...values));
      });
    }, 400);
    const start = performance.now();
    if (scenario === "drag") {
      for (let i = 0; i < 10; i++) {
        const [x, y] = await box("bench-grip");
        const sign = i % 2 ? -1 : 1;
        await page.mouse.move(x, y);
        await page.mouse.down();
        await page.mouse.move(x + 220 * sign, y + 80 * sign, { steps: 22 });
        await page.mouse.up();
        await item("drag-" + (i + 1)).waitFor();
      }
    } else if (scenario === "dialogs") {
      for (let i = 0; i < 5; i++) {
        for (const command of ["open-1", "open-2", "back-2", "back-1"]) {
          await click(command);
          await page.waitForTimeout(280);
        }
        await item("layer-1").waitFor({ state: "detached" });
      }
    } else if (scenario === "list") {
      await page.mouse.move(...await box("readings"));
      for (let i = 0; i < 80; i++) {
        await page.mouse.wheel(0, 70);
        await page.waitForTimeout(30);
      }
      await item("scrolled").waitFor();
    } else {
      await click("stream");
      await item("main-tick-70").waitFor();
    }
    const gaps = (await page.evaluate(() => window.stopCadence())).sort((a, b) => a - b);
    const elapsed = performance.now() - start;
    clearInterval(polling);
    device.sort((a, b) => a - b);
    const after = await readProcess(session);
    const { metrics } = await cdp.send("Performance.getMetrics");
    const heap = metrics.find(m => m.name === "JSHeapUsedSize");
    assert(gaps.length > 15, "Insufficient frame samples");
    assert.deepEqual(errors, []);
    console.log(JSON.stringify({ id, actual, elapsedMs: Math.round(elapsed), raf: gaps.length,
      medianMs: quantile(gaps, .5), p95Ms: quantile(gaps, .95), maxMs: round(gaps.at(-1)),
      systemGpuMedianPct: device.length ? quantile(device, .5) : null, gpuSamples: device.length,
      over33ms: gaps.filter(g => g > 33.4).length, rendererJSHeapMiB: heap ? mib(heap.value) : null,
      gpuProcessEndRssMiB: after.rss, gpuProcessCpuMs: before.pids && before.pids === after.pids
        ? round((after.cpu - before.cpu) * 1000) : null }));
  } finally { clearInterval(polling); await page.close(); }
}

let browser;
try {
  const entry = dir + "/App.tsx";
  writeFileSync(entry, `import { mount, signal, View } from "nsh";
import { Button } from "maomi-ui";
import { GlassBench } from "../../bench/glass-scene";
mount(() => {
  const choice = signal(-1);
  const jobs = ${JSON.stringify(jobs)} as const;
  return () => {
    const job = jobs[choice()];
    return job ? <GlassBench scenario={job.scenario} finish={job.finish} /> :
      <View>{jobs.map((j, i) => <Button testID={j.id} label={j.id} onPress={() => choice.set(i)} />)}</View>;
  };
});
`);
  const built = spawnSync("nsh", ["package", "--target", "web", "--name", "GlassBench", "--id", "org.maomi.glassbench",
    "-o", dir + "/dist", entry], { encoding: "utf8", timeout: 120000 });
  assert.equal(built.status, 0, built.stderr);
  await new Promise((ok, fail) => server.once("error", fail).listen(0, "127.0.0.1", ok));
  browser = await chromium.launch({ executablePath: process.env.NSH_BROWSER, headless: true,
    args: process.env.GLASS_GPU === "1" ? ["--enable-gpu"] : [] });
  const session = await browser.newBrowserCDPSession();
  const { gpu } = await session.send("SystemInfo.getInfo");
  console.log(JSON.stringify({ chromium: browser.version(), renderer: gpu.auxAttributes.glRenderer,
    compositing: gpu.featureStatus.gpu_compositing }));
  for (const job of jobs) if (!ids.length || ids.includes(job.id)) {
    await run(browser, session, "http://127.0.0.1:" + server.address().port, job);
  }
} finally {
  await browser?.close();
  server.close();
  rmSync(dir, { recursive: true, force: true });
}
