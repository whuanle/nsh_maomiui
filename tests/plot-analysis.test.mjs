import { test } from "node:test";
import assert from "node:assert/strict";
import { boxSummary, categoryInterval, comboLayout, compareCalendar, containsRegion } from "../src/extensions/plot/analysis.ts";

test("bar stacks respect the sign, the independent axis and a missing line observation", () => {
  const data = [{ key: "a", label: "A", values: { x: 4, y: -3, z: 1, q: -7, price: 12 } }];
  const series = ["x", "y", "z", "q", "price", "unknown"].map(key => ({
    key, label: key, kind: key === "unknown" ? "line" : "bar", stack: "units", axis: key === "price" ? "right" : "left",
  }));
  const layout = comboLayout(data, series);
  assert.equal(layout.groups, 2);
  assert.deepEqual(layout.domain, { left: [-10, 5], right: [0, 12] });
  assert.deepEqual(layout.points[0].map(p => p?.start), [0, 0, 4, -3, 0, undefined]);
  assert.equal(layout.points[0][5], null);
  assert.equal(comboLayout(data, series, ["y"]).domain.left[0], -7);
  assert.deepEqual(categoryInterval(series, 4, 1), { from: "y", to: "price" });
  assert.equal(categoryInterval(series, -1, 0), null);
});

test("Tukey summaries preserve raw outliers and ignore gaps without mutating the input", () => {
  const raw = [6, 1, 4, 2, null, 3, 80, NaN, 5];
  assert.deepEqual(boxSummary(raw), { low: 1, q1: 2.5, median: 4, q3: 5.5, high: 6, outliers: [80] });
  assert.equal(raw[0], 6);
  assert.equal(boxSummary([NaN, null]), null);
  assert.equal(boxSummary([0]).median, 0);
});

test("even-odd geographic hit testing preserves holes, islands and outside clicks", () => {
  const shape = [[[0, 0], [5, 0], [5, 5], [0, 5]], [[1, 1], [1, 2], [2, 2], [2, 1]], [[8, 8], [8, 9], [9, 9], [9, 8]]];
  assert.equal(containsRegion(shape, [3, 3]), true);
  assert.equal(containsRegion(shape, [1.5, 1.5]), false);
  assert.equal(containsRegion(shape, [8.4, 8.5]), true);
  assert.equal(containsRegion(shape, [6, 7]), false);
});

test("civil year and month comparisons do not invent leap days, missing month ends or zero baselines", () => {
  const observation = (time, value) => ({ time: Date.parse(time), value });
  const sample = [observation("2023-02-28T15:00Z", 12), observation("2024-02-28T15:30Z", 18),
    observation("2024-02-28T16:01Z", 82), observation("2024-03-31T00:00Z", 4)];
  const yoy = compareCalendar(sample, { period: "year", offsetMinutes: 480 });
  assert.deepEqual(yoy[1], { date: "2024-02-28", value: 18, previousDate: "2023-02-28", previous: 12, change: .5 });
  assert.equal(yoy[2].previousDate, null);
  assert.equal(compareCalendar(sample, { period: "month" }).at(-1).previousDate, null);
  const zero = [observation("2026-01-01", 0), observation("2026-01-08", 34)];
  assert.equal(compareCalendar(zero, { period: "week" })[1].change, null);
  assert.throws(() => compareCalendar(sample, { period: "day", offsetMinutes: 990 }), RangeError);
});

test("day grouping accepts an application DST resolver across a 23-hour day", () => {
  const rows = ["2025-03-09T05:01Z","2025-03-10T03:59Z","2025-03-10T04:00Z"].map(time => ({ time: Date.parse(time), value: 3 }));
  const data = compareCalendar(rows, { period: "day", offsetMinutes: time => time < Date.parse("2025-03-09T07:00Z") ? -300 : -240 });
  assert.deepEqual(data[1], { date: "2025-03-10", value: 3, previousDate: "2025-03-09", previous: 6, change: -.5 });
});
