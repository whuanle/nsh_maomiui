import { expect, open, test, type App } from "nsh/test";

const start = () => open("../cases/video-case.tsx", { platform: "windows", width: 800, height: 640 });

// Headless provides no media decoder. Probe its documented image stub rather
// than treating an actual player's load timeout as an unsupported platform.
async function headless(app: App) {
  try {
    await app.failImages("data:image/x-unused*");
    return true;
  } catch (e) {
    if (e instanceof Error && e.message.includes("failImages") && e.message.includes("headless only")) return false;
    throw e;
  }
}

test("Video fallback retries a failed source and recovers on replacement", async () => {
  const app = await open("./media.fixture.tsx", { platform: "windows", width: 520, height: 680 });
  const stub = await headless(app);
  await app.waitFor("Still");
  expect(app.shows("id:player")).toBe(false);
  await app.press("Invalid");
  if (!stub) {
    await app.waitFor("Failures 1");
    await app.waitFor("Still");
    expect(app.shows("id:player")).toBe(false);
    await app.press("Retry");
    await app.waitFor("Failures 2");
  }
  await app.press("Restore");
  await app.waitFor("id:player");
  if (!stub) await app.waitFor("Ready");
  expect(app.shows("Still")).toBe(false);
});

test("local video unmounts while disabled and starts with fresh controls when reopened", async () => {
  const app = await start();
  await app.waitFor("id:clip");
  expect(app.shows("id:cover")).toBe(true);
  await app.press("id:toggle-player");
  await app.waitFor("id:still");
  expect(app.shows("id:clip")).toBe(false);
  expect(app.shows("id:play")).toBe(false);
  await app.press("id:toggle-player");
  await app.waitFor("id:clip");
  expect(app.shows("id:still")).toBe(false);
  expect(app.shows("label:播放")).toBe(true);
});

test("the decoder advances, pauses, seeks, ends and restarts a local clip", async () => {
  const app = await start();
  await app.waitFor("id:clip");
  if (await headless(app)) {
    expect(app.enabled("id:play")).toBe(false);
    expect(app.enabled("id:seek")).toBe(false);
    expect(app.shows("正在加载")).toBe(true);
    return;
  }
  await app.waitFor("640 × 360 · 6.0 秒");
  const position = () => Number(app.texts().find(t => t.endsWith(" / 6.0 秒"))?.split(" ")[0]);
  await app.press("id:play");
  await app.waitUntil(() => position() >= 0.3);
  expect(app.shows("id:cover")).toBe(false);
  await app.press("id:play");
  await app.waitFor("已暂停");
  await app.wait(350);
  const paused = position();
  await app.wait(550);
  expect(position()).toBe(paused);
  await app.press("id:seek");
  await app.waitUntil(() => position() !== paused && position() > 3 && position() < 6);
  await app.waitFor("已结束");
  await app.press("id:play");
  await app.waitUntil(() => position() > 0 && position() < 3);
  await app.press("id:toggle-player");
  await app.waitFor("id:still");
  expect(app.shows("id:clip")).toBe(false);
});

test("an invalid source gives a still frame and retry opens a new video", async () => {
  const app = await start();
  const stub = await headless(app);
  if (!stub) {
    await app.waitFor("640 × 360 · 6.0 秒");
    await app.press("id:play");
  }
  await app.press("id:bad-source");
  if (stub) {
    await app.waitFor("id:invalid-clip");
    expect(app.shows("id:clip")).toBe(false);
  } else {
    await app.waitFor("视频无法播放");
    expect(app.shows("id:still")).toBe(true);
    expect(app.shows("id:invalid-clip")).toBe(false);
  }
  await app.press("id:restore");
  await app.waitFor("id:clip");
  if (!stub) await app.waitFor("640 × 360 · 6.0 秒");
  expect(app.shows("label:播放")).toBe(true);
});
