import { expect, test } from "nsh/test";
import { buildData } from "./data";

test("bounded pages cover both ends and refill only near an edge", () => {
  const data = buildData(10_000);
  expect(data.windowStart(0, { start: 200, end: 222 })).toBe(0);
  expect(data.windowStart(0, { start: 240, end: 262 })).toBe(144);
  const last = data.windowStart(144, { start: 9978, end: 10_000 });
  expect(last).toBe(9744);
  expect(data.rows(last).length).toBe(256);
  expect(data.rows(last)[255][1]).toBe("Row 10000");
  expect(data.windowStart(last, { start: 0, end: 22 })).toBe(0);
});

test("sorting reorders the full id index across pages and keeps the selected id", () => {
  const data = buildData(10_000);
  const id = data.idAt(3);
  data.sort(true);
  expect(data.rowOf(id)).toBe(411);
  expect(data.rows(400)[11]).toEqual([4, "Row 4", "ready", 411]);
  expect(data.rows(9744)[255][3]).toBe(9999);
  data.sort(false);
  expect(data.rowOf(id)).toBe(9588);
  expect(data.rows(9500)[88]).toEqual([4, "Row 4", "ready", 411]);
});
