import { test } from "node:test";
import assert from "node:assert/strict";
import { createPlotRefresh, createSampleBuffer, groupSummary, movingAverage, plotViewport,
  nearestPlotSample, quantile, relativeChange, splitPlotRuns, summarize, windowSummary } from "../src/extensions/plot/series.ts";

test("raw statistics skip missing measurements, align half-open windows and preserve zero", () => {
  assert.deepEqual(summarize([2, 0, -4, null, NaN, undefined, Infinity]),
    { count: 3, missing: 4, sum: -2, mean: -2 / 3, min: -4, max: 2 });
  assert.equal(summarize([]).max, null);
  assert.deepEqual(movingAverage([null, 0, 6, null, NaN, 9], 2), [null, 0, 3, 6, null, 9]);
  assert.equal(relativeChange(12, 0), null);
  assert.equal(relativeChange(12, 10), 0.2);
  assert.equal(relativeChange(-5, -10), 0.5);
  assert.equal(quantile([3, 2, null, -2, 1, NaN], 0.5), 1.5);
  assert.equal(quantile([], 1), null);
  assert.throws(() => quantile([2], 1.5), RangeError);
  assert.throws(() => movingAverage([], 0), RangeError);
  const rows = [{ time: 99, value: 8 }, { time: 100, value: -2 }, { time: 109, value: 5 }];
  assert.equal(groupSummary(rows, r => r.value > 0, r => r.value).get(true).sum, 13);
  assert.equal(windowSummary(rows, 10, 100).get(100).sum, 3);
  assert.equal(windowSummary(rows, 10, 100).get(90).sum, 8);
  assert.throws(() => windowSummary(rows, 0), RangeError);
});

test("bounded acquisition counts late, duplicate, invalid and evicted samples independently of alarms", () => {
  const alarms = [];
  const b = createSampleBuffer({ capacity: 4, lower: 1, upper: 8, onAlarm: p => alarms.push(p.value) });
  assert.equal(b.stale(0, 100), true);
  assert.deepEqual(b.sample(4), []);
  assert.equal(b.append([0, 1, 4, 6, 10].map((value, time) => ({ time, value }))), 5);
  b.push(4, 100);
  b.push(2, -100);
  b.push(5, NaN);
  assert.deepEqual(b.stats, { accepted: 5, late: 1, duplicate: 1, invalid: 1, alarms: 2, evicted: 1 });
  assert.deepEqual(alarms, [0, 10]);
  assert.deepEqual(b.range, { from: 1, to: 4 });
  assert.equal(b.stale(104, 100), false);
  assert.equal(b.stale(105, 100), true);
  assert.equal(b.summary().sum, 21);
  assert.deepEqual(b.sample(4, { from: 1, to: 2 }), [{ time: 1, value: 1 }, { time: 2, value: 4 }]);
  assert.throws(() => b.sample(3), RangeError);
  assert.throws(() => createSampleBuffer({ capacity: 0 }), RangeError);
});

test("spikes and valleys survive decimation, zoom, wraparound and opposite pan directions", () => {
  const b = createSampleBuffer({ capacity: 10000 });
  for (let i = 0; i < 25000; i++) b.push(i, i === 18005 ? 500 : i === 18006 ? -501 : i % 5);
  const display = b.sample(200);
  assert.ok(display.length <= 200);
  assert.equal(display[0].time, 15000);
  assert.equal(display.at(-1).time, 24999);
  assert.ok(display.every((p, i) => !i || p.time > display[i - 1].time));
  assert.ok(display.some(p => p.value === 500));
  assert.ok(display.some(p => p.value === -501));
  assert.equal(b.summary().count, 10000);
  assert.deepEqual(plotViewport(b.range, 50, 0), { from: 15000, to: 15050 });
  assert.deepEqual(plotViewport(b.range, 50, 30000), { from: 24949, to: 24999 });
  assert.deepEqual(plotViewport(b.range, 50000), b.range);
  const zoom = plotViewport(b.range, 2, 18006);
  assert.deepEqual(b.sample(4, zoom).map(p => p.value), [4, 500, -501]);
  assert.equal(b.summary(zoom).sum, 3);
  assert.throws(() => plotViewport(b.range, 0), RangeError);
});

test("refresh merges pending work, and a late frame after disposal is harmless", () => {
  let renders = 0, frame, cancelled;
  const pump = createPlotRefresh(() => renders++, f => { frame = f; return 0; }, handle => { cancelled = handle; });
  pump.request();
  pump.request();
  pump.request();
  assert.equal(pump.merged, 2);
  frame();
  assert.equal(renders, 1);
  pump.request();
  pump.dispose();
  pump.dispose();
  assert.equal(cancelled, 0);
  frame();
  pump.request();
  assert.equal(renders, 1);
});

test("sampling never bridges missing intervals, even when both outage edges are dropped", () => {
  const series = createSampleBuffer({ capacity: 1000, maxInterval: 5 });
  for (let i = 0; i < 800; i++) series.push(i < 400 ? i : i + 200, i);
  const reduced = series.sample(4);
  assert.deepEqual(reduced.map(p => p.time), [0, 1, 998, 999]);
  assert.deepEqual(splitPlotRuns(reduced).map(run => run.length), [2, 2]);
  const measured = series.sample(10, { from: 397, to: 602 });
  assert.deepEqual(splitPlotRuns(measured).map(run => run.length), [3, 3]);
  assert.equal(nearestPlotSample(measured, 500), undefined);
  assert.equal(nearestPlotSample(measured, 600).value, 400);
  assert.equal(nearestPlotSample(measured, 601.7).value, 402);
  assert.equal(nearestPlotSample(measured, 605), undefined);
  assert.equal(series.summary().count, 800);
  assert.equal(series.append([{ time: 1000, value: 8, breakBefore: true }]), 1);
  assert.equal(splitPlotRuns(series.sample(20)).length, 3);
  for (let i = 1001; i <= 2001; i++) series.push(i, 2);
  assert.equal(splitPlotRuns(series.sample(20)).length, 1);
  assert.throws(() => createSampleBuffer({ capacity: 4, maxInterval: -1 }), RangeError);
});

test("wrapped and clipped extrema retain chronological order, ties and break markers", () => {
  // Compare against a contiguous reference built from the original observations.
  for (const capacity of [5, 12, 31, 88, 257]) {
    const buffer = createSampleBuffer({ capacity });
    const input = [];
    let run = 0;
    for (let t = 0; t < capacity * 3 + 4; t++) {
      const value = (t * t + 11 * t) % 13;
      const gap = t % 17 === 4;
      if (gap) run++;
      buffer.push(t, value, gap);
      input.push({ time: t, value, run });
      if (input.length > capacity) input.shift();
      if (input.length < capacity || t % 7) continue;
      for (const limit of [4, 5, 6, 15, 36, 100]) {
        const from = input[0].time + t % 3;
        const to = t - t % 2;
        const rows = input.filter(p => p.time >= from && p.time <= to);
        const result = [];
        if (rows.length <= limit) result.push(...rows);
        else {
          result.push(rows[0]);
          const n = Math.floor((limit - 2) / 2);
          const start = b => 1 + Math.floor(b * (rows.length - 2) / n);
          for (let b = 0; b < n; b++) {
            const part = rows.slice(start(b), start(b + 1));
            const low = part.reduce((a, x) => x.value < a.value ? x : a);
            const high = part.reduce((a, x) => x.value > a.value ? x : a);
            result.push(...part.filter(p => p === low || p === high));
          }
          result.push(rows.at(-1));
        }
        assert.deepEqual(buffer.sample(limit, { from, to }), result.map(({ time, value, run }, i) =>
          i && result[i - 1].run !== run ? { time, value, breakBefore: true } : { time, value }));
      }
    }
  }
});
