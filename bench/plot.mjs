// node --expose-gc bench/plot.mjs > results.json
import { createSampleBuffer, quantile } from "../src/extensions/plot/series.ts";
import { cpus, release, platform } from "node:os";
const now = () => performance.now();
const rows = [];
const value = i => i === 7654 ? 500 : Math.sin(i / 23);
function measure(work) {
  const started = now();
  work();
  return +(now() - started).toFixed(3);
}
for (const size of [10000, 100000, 1000000]) {
  const ring = createSampleBuffer({ capacity: size, upper: 100 });
  const loadMs = measure(() => { for (let i = 0; i < size; i++) ring.push(i, value(i)); });
  const copyMs = measure(() => ring.sample(size));
  let display;
  const sampleMs = measure(() => { display = ring.sample(800); });
  if (!display.some(p => p.value === 500)) throw Error("extremum lost");
  const zoomMs = measure(() => ring.sample(800, { from: 7500, to: 7900 }));
  rows.push({ size, points: display.length, loadMs, copyMs, sampleMs, zoomMs });
}
for (const channels of [8, 32]) for (const hz of [200, 2000, 10000]) {
  const capacity = 8192, refresh = 10, frames = 600;
  const rings = Array.from({ length: channels }, () => createSampleBuffer({ capacity }));
  const elapsed = [], heap = [];
  let index = 0;
  const cpu = process.cpuUsage();
  for (let f = 0; f < frames; f++) {
    elapsed.push(measure(() => {
      for (const ring of rings) {
        for (let i = 0; i < hz / refresh; i++) ring.push(index + i, value(index + i));
        ring.sample(400);
      }
      index += hz / refresh;
    }));
    if (f % 100 === 99) {
      global.gc?.();
      heap.push(process.memoryUsage().heapUsed);
    }
  }
  const used = process.cpuUsage(cpu);
  if (!rings.every(r => r.length === capacity && r.stats.accepted === index)) throw Error("unbounded");
  rows.push({ channels, hz, refresh, frames, capacity, cpuMs: (used.user + used.system) / 1000,
    p95Ms: +quantile(elapsed, 0.95).toFixed(3), pointsPerSecond: Math.round(index * channels * 1000 /
      elapsed.reduce((sum, d) => sum + d, 0)), heap });
}
console.log(JSON.stringify({ environment: [process.version, cpus()[0].model, platform(), release()],
  gc: !!global.gc, rows }, null, 2));
