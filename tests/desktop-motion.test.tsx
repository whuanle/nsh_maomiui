import { expect, open, test } from "nsh/test";

test("playback follows list visibility, stops in background and leaves no animation on re-entry", async () => {
  const app = await open("../cases/desktop-studio-case.tsx", {
    width: 1040, height: 740, platform: "windows", reducedMotion: false,
  });
  await app.press("id:desktop-tab-2");
  await app.waitFor("id:play-orbit");
  await app.press("id:effect-play");
  await app.waitFor("id:playing-orbit");
  expect(app.count("演示中")).toBeLessThan(36);
  await app.scroll("id:desktop-scroll", 1180);
  await app.waitUntil(() => !app.shows("id:playing-orbit"));
  await app.scroll("id:desktop-scroll", -1180);
  await app.waitFor("id:play-orbit");
  expect(app.shows("id:playing-orbit")).toBe(false);
  await app.press("id:play-orbit");
  await app.waitFor("id:playing-orbit");
  await app.press("id:desktop-tab-0");
  expect(app.shows("id:desktop-motion")).toBe(false);
  await app.press("id:desktop-tab-2");
  await app.waitFor("id:play-orbit");
  expect(app.shows("id:playing-orbit")).toBe(false);
  await app.press("id:play-orbit");
  try { await app.setLifecycle("background"); }
  catch (error) {
    if (error instanceof Error && error.message.includes("headless only")) return;
    throw error;
  }
  await app.setLifecycle("active");
  expect(app.shows("id:playing-orbit")).toBe(false);
});

test("reduced motion keeps the new reading and skips the playback timer", async () => {
  const app = await open("../cases/desktop-studio-case.tsx", {
    width: 1040, height: 740, platform: "windows", reducedMotion: true,
  });
  await app.press("id:desktop-tab-2");
  await app.type("id:effect-search", "battery");
  await app.press("id:play-battery");
  await app.waitFor("88%");
  expect(app.shows("id:playing-battery")).toBe(false);
});

test("a separate meter stops while hidden or minimized and resumes at the latest reading", async () => {
  const app = await open("./desktop-lifecycle.fixture.tsx", { platform: "windows", reducedMotion: false });
  if (app.shows("Single surface")) return;
  const meter = app.window("meter");
  await app.waitFor("20%");
  await app.press("Focus");
  await app.waitFor("Meter active");
  await app.press("Hide");
  await app.waitFor("Hidden");
  expect(meter.state()?.visible).toBe(false);
  await app.press("Read");
  await app.press("Focus");
  await app.waitFor("80%");
  await app.waitFor("Meter active");
  await app.press("Minimize");
  await app.waitUntil(() => meter.state()?.minimized === true);
  await app.press("Focus");
  await app.waitFor("Meter active");
  expect(meter.state()?.visible).toBe(true);
  expect(app.shows("80%")).toBe(true);
});

test("normal playback expires and the wall can replay without adding another loop", async () => {
  const app = await open("../cases/desktop-studio-case.tsx", {
    width: 1050, height: 780, platform: "windows", reducedMotion: false,
  });
  await app.press("id:desktop-tab-2");
  await app.waitFor("id:play-orbit");
  await app.press("id:play-orbit");
  await app.waitFor("id:playing-orbit");
  await app.wait(2650);
  expect(app.shows("id:playing-orbit")).toBe(false);
  await app.press("id:play-orbit");
  await app.waitFor("id:playing-orbit");
  await app.press("id:reset-orbit");
  expect(app.shows("id:playing-orbit")).toBe(false);
}, 30000);
