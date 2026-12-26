import { type App, expect, open } from "nsh/test";
import type { BenchSize, Variant } from "./data";

function fields(app: App, prefix: string) {
  const line = app.texts().find(text => text.startsWith(prefix + " "));
  if (!line) throw new Error(`Missing ${prefix} reading`);
  return line.split(" ");
}

// NSH can reuse row nodes out of order. Match the entire visible set, not
// the iteration order of app.texts() or just the range notification.
export function checkWindow(app: App, rows: BenchSize, sorted = false) {
  const [, range, , count, notified, builds, buildMs] = fields(app, "Rows");
  const [start, end] = range.split("-").map(Number);
  expect(Number(count)).toBe(rows);
  expect(end).toBeGreaterThan(start);
  const ids = app.texts().filter(t => /^Row \d+$/.test(t)).map(t => Number(t.slice(4)));
  const ordered = ids.map(id => ({ id, y: app.layout(`text:Row ${id}`)!.y })).sort((a, b) => a.y - b.y);
  const ranks = ordered.map(({ id }) => sorted ? ((id - 1) * 137) % rows : id - 1);
  expect(ranks).toEqual(Array.from({ length: end - start }, (_, i) => start + i));
  return { start, end, notified: Number(notified), builds: Number(builds), buildMs: Number(buildMs) };
}

export async function runBenchmark(entry: string, variant: Variant, rows: BenchSize, long = false) {
  const metrics: Record<string, number> = {};
  const phase = (name: string) => console.log("BENCH_PHASE", name);
  const begin = performance.now();
  const app = await open(entry, {
    platform: "windows", width: 1280, height: 800, host: { params: { rows, variant } },
  });
  await app.waitFor("text:/^Row 1$/");
  metrics.readyMs = performance.now() - begin;
  const [, kind, index, first, scale, foreground] = fields(app, "Data");
  expect(kind).toBe(variant);
  metrics.indexMs = Number(index);
  metrics.firstPageMs = Number(first);
  metrics.scale = Number(scale);
  const initial = checkWindow(app, rows);
  expect(initial.start).toBe(0);

  async function measure(name: string, action: () => Promise<void>) {
    phase(name);
    const start = performance.now();
    await action();
    metrics[name + "Ms"] = performance.now() - start;
  }
  const press = (id: string) => app.press("id:" + id);
  await measure("select", () => app.press("text:Row 4"));
  await app.waitFor("text:/^Selected 4 3 0 /");
  await app.keyboard.press("enter");
  await app.waitFor("text:/^Selected 4 3 1 /");

  const steps: Array<{ name: string; [key: string]: string | number }> = [];
  let previous = initial;
  async function scroll(name: string, distance: number) {
    const start = Date.now();
    await measure(name, () => app.scroll("id:bench-table", distance));
    const returned = Date.now();
    const next = checkWindow(app, rows);
    if (distance > 0) expect(next.start).toBeGreaterThan(previous.start);
    else expect(next.start).toBe(0);
    expect(app.shows("text:/^Selected 4 3 1 /")).toBe(true);
    steps.push({
      name, distance, start: next.start, end: next.end,
      rangeMs: next.notified - start, afterRangeMs: returned - next.notified,
      builds: next.builds - previous.builds, buildMs: next.buildMs - previous.buildMs,
    });
    previous = next;
  }
  await scroll("short", 1120);
  for (let i = 1; i <= 5; i++) await scroll("series" + i, 1120);
  expect(previous.builds).toBeGreaterThan(initial.builds);
  if (long) {
    await press("top");
    previous = checkWindow(app, rows);
    expect(previous.start).toBe(0);
    await scroll("long", 28000);
    await scroll("longReturn", -28000);
  }

  await measure("jump", () => press("last"));
  await app.waitFor(`text:/^Row ${rows}$/`);
  expect(checkWindow(app, rows).end).toBe(rows);
  await measure("return", () => press("top"));
  await app.waitFor("text:/^Row 1$/");
  expect(checkWindow(app, rows).start).toBe(0);
  await press("read");
  await app.waitFor("text:Read 1 3 ID,Name,Status,Value 180");

  const idX = app.layout("text:ID")!.x;
  const nameX = app.layout("text:Name")!.x;
  await measure("pin", () => press("pin"));
  await press("right");
  expect(app.layout("text:ID")!.x).toBe(idX);
  expect(app.layout("text:Name")!.x).toBeLessThan(nameX);
  await press("left");
  await measure("resize", () => app.drag("id:resize:name", { x: 40, y: 0 }));
  await measure("move", () => app.drag("text:Status", { x: -170, y: 0 }));
  await press("read");
  await app.waitFor("text:Read 2 3 ID,Status,Name,Value 220");
  await press("right");
  await measure("sort", () => press("sort:value"));
  await app.waitFor("text:/^Selected 4 411 1 ascending /");
  metrics.sortIndexMs = Number(fields(app, "Selected")[5]);
  expect(checkWindow(app, rows, true).start).toBe(0);
  await press("selected");
  await app.waitFor("text:/^Row 4$/");
  checkWindow(app, rows, true);
  await measure("theme", () => press("theme"));
  expect(fields(app, "Data")[5]).not.toBe(foreground);
  await press("read");
  await app.waitFor("text:Read 3 411 ID,Status,Name,Value 220");
  expect(app.shows("text:/^Selected 4 411 1 ascending /")).toBe(true);
  checkWindow(app, rows, true);
  await measure("unmount", () => press("close"));
  await app.waitFor("Unmounted");
  expect(app.shows("id:bench-table")).toBe(false);
  phase("idle");
  await app.wait(2100);
  console.log("BENCH_RESULT", JSON.stringify({ variant, rows, metrics, steps }));
}
