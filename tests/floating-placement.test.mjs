import { test } from "node:test";
import assert from "node:assert/strict";
import { placeFloatingWindow, validFloatingAnchor } from "../src/framework/shell/floating-placement.ts";

const rect = (x, y, width = 76, height = 76) => ({ origin: { x, y }, size: { width, height } });
const left = { id: "external", scaleFactor: 1.5, visibleBounds: rect(-1280, -64, 1280, 780) };
const main = { id: "main", primary: true, scaleFactor: 2, visibleBounds: rect(0, 32, 1440, 820) };
const displays = [main, left];
const panelSize = { width: 360, height: 250 };

test("a drag chooses the screen with the greatest intersection, in points", () => {
  const first = placeFloatingWindow(rect(-55, 33), displays);
  assert.equal(first.entry.displayId, left.id);
  assert.deepEqual(first.bounds, rect(-76, 33));
  assert.deepEqual(placeFloatingWindow(rect(3, 42), displays).bounds, rect(3, 42));
  assert.deepEqual(placeFloatingWindow(rect(3, 42), displays, { snap: 6 }).bounds, rect(0, 42));
  assert.deepEqual(placeFloatingWindow(rect(3, 42), displays, { snap: true }).bounds, rect(0, 32));
});

test("a near-edge panel opens inward, survives monitor removal and restores only its entry", () => {
  const open = placeFloatingWindow(rect(-78, 638), displays, { panelSize, snap: true });
  assert.deepEqual(open.bounds, rect(-360, 466, 360, 250));
  assert.deepEqual(placeFloatingWindow(open.entry, displays).bounds, rect(-76, 640));
  const detached = placeFloatingWindow(JSON.parse(JSON.stringify(open.entry)), [main], { panelSize });
  assert.deepEqual(detached.bounds, rect(1080, 602, 360, 250));
  assert.deepEqual(placeFloatingWindow(detached.entry, [main]).bounds, rect(1364, 776));
  const moved = { ...main, visibleBounds: rect(50, 0, 880, 530), scaleFactor: 1 };
  assert.deepEqual(placeFloatingWindow(detached.entry, [moved]).bounds, rect(854, 454));
});

test("a restored toolbar or panel fits tiny work areas and a display reset preserves metadata", () => {
  const entry = placeFloatingWindow(rect(-2400, -940, 324, 50), displays).entry;
  assert.deepEqual(placeFloatingWindow(entry, []).entry, entry);
  assert.deepEqual(placeFloatingWindow(entry, [main]).bounds, rect(0, 32, 324, 50));
  const tiny = [{ ...main, visibleBounds: rect(40, 60, 180, 45) }];
  assert.deepEqual(placeFloatingWindow(entry, tiny, { panelSize }).bounds, tiny[0].visibleBounds);
  for (const broken of [null, {}, rect(0, Infinity), rect(0, 10, -1), { ...entry, workArea: [] }]) {
    assert.equal(validFloatingAnchor(broken), false);
  }
  assert.throws(() => placeFloatingWindow(entry, displays, { panelSize: { width: NaN, height: 0 } }), RangeError);
});
