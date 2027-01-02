import { expect, open, test } from "nsh/test";

test("Spin skips short requests, cancels stale timers and keeps its children mounted", async () => {
  const app = await open("./spin.fixture.tsx", { clock: {}, reducedMotion: false });
  const shown = () => app.shows("id:region-indicator");
  await app.press("id:counter");
  await app.press("id:toggle");
  await app.wait(100);
  expect(shown()).toBe(false);
  await app.press("id:toggle");
  await app.wait(600);
  expect(shown()).toBe(false);
  await app.press("id:toggle");
  await app.wait(550);
  expect(shown()).toBe(true);
  expect(app.accessibility("id:region")?.busy).toBe(true);
  await app.press("id:toggle");
  expect(shown()).toBe(false);
  expect(app.shows("Rows 1")).toBe(true);
});

test("Spin accepts zero, clamps progress and resumes indeterminate mode with reduced motion", async () => {
  const app = await open("./spin.fixture.tsx", { reducedMotion: true });
  expect(app.accessibility("id:message")?.label).toBe("Syncing");
  expect(app.accessibility("id:track")?.role).toBe("progressbar");
  await app.press("id:advance");
  expect(app.shows("0%")).toBe(true);
  await app.press("id:advance");
  expect(app.shows("100%")).toBe(true);
  await app.press("id:advance");
  expect(app.shows("100%")).toBe(false);
  expect(app.shows("Fetching")).toBe(true);
  expect(app.shows("id:progress-indicator")).toBe(true);
});
