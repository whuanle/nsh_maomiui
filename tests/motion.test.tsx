import { expect, open, test } from "nsh/test";

test("motion view can leave, return and reverse a layout change", async () => {
  const app = await open("../cases/motion-case.tsx", { reducedMotion: false });
  await app.waitFor("id:motion-card");
  await app.press("id:motion-toggle");
  await app.waitFor("id:motion-card", { state: "gone" });
  await app.press("id:motion-toggle");
  await app.waitFor("id:motion-card");
  await app.press("id:motion-sort");
  await app.waitFor("1 · 1043");
  await app.press("id:motion-sort");
  await app.waitFor("1 · 1042");
  expect(app.shows("id:motion-card")).toBe(true);
});

test("reduced motion still commits visibility and list order", async () => {
  const app = await open("../cases/motion-case.tsx", { platform: "macos", reducedMotion: true });
  await app.press("id:motion-toggle");
  expect(app.shows("id:motion-card")).toBe(false);
  await app.press("id:motion-sort");
  expect(app.shows("1 · 1043")).toBe(true);
  await app.press("id:motion-toggle");
  expect(app.shows("id:motion-card")).toBe(true);
});

test("reversing an exit keeps its child and reducing motion finishes the next exit", async () => {
  const app = await open("./motion.fixture.tsx", { reducedMotion: false });
  await app.press("Reverse");
  await app.wait(1000);
  expect(app.shows("Removed 0")).toBe(true);
  expect(app.shows("Panel content")).toBe(true);
  await app.press("Reduce");
  await app.waitFor("Removed 1");
  expect(app.shows("Panel content")).toBe(false);
  await app.press("Show");
  expect(app.shows("Panel content")).toBe(true);
});

test("only an edge drag can request back and a guard veto allows another attempt", async () => {
  const app = await open("./motion.fixture.tsx", { platform: "android" }).catch(error => {
    if (error.code !== "ERR_NSH_TEST_UNSUPPORTED") throw error;
    // Desktop and Web hosts exercise the same gesture recognizer at phone width.
    return open("./motion.fixture.tsx", { width: 390, height: 844 });
  });
  await app.press("Open detail");
  await app.waitFor("id:detail-surface");
  const swipe = () => app.drag("id:leading-edge", { x: 200 });
  await app.drag("id:detail-surface", { x: 150 });
  await app.drag("id:leading-edge", { x: 20 });
  expect(app.shows("Attempts 0")).toBe(true);
  await swipe();
  await app.waitFor("Attempts 1");
  await app.press("Allow back");
  await swipe();
  await app.waitFor("Open detail");
});

test("switch reversal preserves the keyed panel and drops superseded exits", async () => {
  const app = await open("./motion-layers.fixture.tsx", { reducedMotion: false });
  const panel = app.texts().find(text => text.startsWith("A-"))!;
  await app.press("Reverse");
  await app.waitFor("Disposed-B");
  expect(app.shows(panel)).toBe(true);
  await app.press("Supersede");
  await app.waitFor("Disposed-BAB");
  expect(app.texts().filter(text => text.startsWith("C-")).length).toBe(1);
});

test("group retains reinserted rows and finishes staggered exits in reverse order", async () => {
  const app = await open("./motion-layers.fixture.tsx", { reducedMotion: false });
  const row = app.texts().find(text => text.startsWith("b-"))!;
  await app.press("Reinsert");
  await app.wait(650);
  expect(app.shows(row)).toBe(true);
  expect(app.shows("Disposed-")).toBe(true);
  await app.press("Hide");
  await app.waitFor("Disposed-abc");
});

test("out-in waits for exit and mounts only the latest requested key", async () => {
  const app = await open("./motion-layers.fixture.tsx", { reducedMotion: false });
  await app.press("Sequential");
  await app.waitUntil(() => app.texts().some(text => text.startsWith("C-")));
  expect(app.shows("Disposed-A")).toBe(true);
});

test("reduced motion skips delays for both groups and switches", async () => {
  const app = await open("../cases/motion-case.tsx", { reducedMotion: true });
  await app.press("id:motion-next");
  expect(app.shows("id:trip-1042")).toBe(false);
  expect(app.shows("id:trip-1044")).toBe(true);
  await app.press("id:motion-group-toggle");
  expect(app.shows("id:order-1042")).toBe(false);
  await app.press("id:motion-group-toggle");
  expect(app.shows("id:order-1043")).toBe(true);
});
