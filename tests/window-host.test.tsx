import { expect, open, test } from "nsh/test";

const start = () => open("./window-host.fixture.tsx", { platform: "windows", width: 720, height: 680 });

test("preview stays lazy and embedded monitors have isolated layout, messages, guards and cleanup", async () => {
  const app = await start();
  await app.waitFor("Running 2 managed 0");
  expect(app.shows("Preview C 0")).toBe(true);
  await app.waitFor("A 300x360");
  await app.waitFor("A bounds 300");
  await app.press("Next A");
  await app.waitFor("embedded/A/1/main/true");
  expect(app.shows("embedded/B/0/main/true")).toBe(true);
  await app.press("Resize A");
  await app.waitFor("Resize false");
  await app.press("Send A");
  await app.waitFor("Message A");
  await app.press("Guard A");
  await app.press("Finish A");
  expect(app.shows("Next A")).toBe(true);
  await app.press("Guard A");
  await app.press("Finish A");
  await app.waitFor("Confirmed 1");
  await app.waitFor("Running 1 managed 0");
  await app.press("Toggle B");
  await app.waitFor("Running 0 managed 0");
  await app.press("Toggle B");
  await app.waitFor("Running 1 managed 0");
});

test("a top-level monitor re-embeds on close and stays alive after its dashboard unmounts", async () => {
  const app = await start();
  await app.press("Next A");
  await app.press("Pop A");
  if (app.shows("Single surface A")) {
    await app.waitFor("Inline only");
    expect(app.shows("Running 2 managed 0")).toBe(true);
    expect(app.shows("embedded/A/1/main/true")).toBe(true);
    return;
  }
  await app.waitFor("native/A/1/root/true");
  await app.waitFor("Running 2 managed 1");
  expect(app.shows("Preview A 1")).toBe(true);
  expect(app.shows("embedded/B/0/main/true")).toBe(true);
  await app.press("Next A");
  await app.window("camera-a").pressClose();
  await app.waitFor("embedded/A/2/main/true");
  await app.waitFor("Running 2 managed 0");
  await app.press("Preview C 0");
  await app.waitFor("native/C/0/root/true");
  await app.press("Preview C 0");
  await app.waitFor("Running 3 managed 1");
  await app.press("Toggle dashboard");
  await app.waitFor("Running 1 managed 1");
  await app.press("Next C");
  await app.waitFor("native/C/1/root/true");
  await app.window("camera-c").pressClose();
  await app.waitFor("Running 0 managed 0");
});

test("a detached monitor remains interactive after the main OS window closes", async () => {
  const app = await start();
  if (app.shows("Single surface A")) return;
  await app.press("Pop B");
  await app.waitFor("native/B/0/root/true");
  await app.press("Pop A");
  await app.waitFor("Running 2 managed 2");
  await app.window("camera-a").pressClose();
  await app.waitFor("embedded/A/0/main/true");
  await app.window("main").pressClose();
  await app.waitFor("native/B/0/root/true");
  expect(app.windowIds()).toEqual(["camera-b"]);
  await app.press("Next B");
  await app.waitFor("native/B/1/root/true");
});

test("dashboard adds and removes keyed cards and keeps the paused state across modes", async () => {
  const app = await open("../cases/window-host-case.tsx", { platform: "windows", width: 1040, height: 680 });
  await app.press("id:pause-1");
  await app.waitFor("客厅 · 已暂停");
  await app.press("id:mode-1");
  expect(app.shows("客厅 · 已暂停")).toBe(false);
  await app.press("id:mode-1");
  await app.waitFor("客厅 · 已暂停");
  await app.press("添加监视器");
  await app.waitFor("监视器 4 · 采样中");
  await app.press("id:remove-2");
  expect(app.shows("卧室 · 采样中")).toBe(false);
  expect(app.shows("客厅 · 已暂停")).toBe(true);
});
