// Time data preparation only. Canvas, layout and frame presentation are separate.
import { createSeriesIndex, seriesWindow } from "../../src/extensions/plot/indexed.ts";
import assert from "node:assert/strict";
import { performance } from "node:perf_hooks";
const n = 1_000_000, width = 1000;
const input = Float64Array.from({length:n}, (_,i) => 45+18*Math.sin(i/14000)+4*Math.cos(i/770));
input[734321] = 126;
input[281234] = -28;
input.fill(NaN,485000,510000);
const start = performance.now();
const series = createSeriesIndex(input);
const buildMs = performance.now() - start;
const all = series.sample(width);
assert(all.some(v => v.index === 734321) && all.some(v => v.index === 281234) && all.some(v => v.breakBefore));
const times = [];
for (let i=-20; i<200; i++) {
  const span = [n,250000,4096,400][(i+20)%4];
  const range = seriesWindow(n,span,n*(.5+.45*Math.sin(i/18)));
  const t = performance.now();
  const stats = series.summary(range);
  const points = series.sample(width,range);
  if (i>=0) times.push(performance.now()-t);
  assert.equal(stats.count+stats.missing, span);
  assert(points.length <= width*4);
  if (stats.count) {
    assert.equal(stats.min,Math.min(...points.map(p => p.value)));
    assert.equal(stats.max,Math.max(...points.map(p => p.value)));
  }
}
times.sort((a,b) => a-b);
console.log(JSON.stringify({runtime:process.version,samples:n,width,drawn:all.length,byteLength:series.byteLength,
  buildMs,queries:times.length,p50Ms:times[99],p95Ms:times[189],maxMs:times[199]},null,2));
