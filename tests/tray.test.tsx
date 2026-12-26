import { expect, open, test } from "nsh/test";

const start = () => open("../cases/tray-case.tsx", { platform: "windows", width: 560, height: 430 });

test("the timer pauses, resets and resumes independently of the tray", async () => {
  const app = await start();
  await app.waitFor("计时中");
  await app.press("id:tray-clock");
  await app.waitFor("已暂停");
  await app.press("id:tray-reset");
  await app.wait(1100);
  expect(app.shows("00:00")).toBe(true);
  await app.press("id:tray-clock");
  await app.waitFor("计时中");
  await app.waitFor("00:00", { state: "gone" });
  expect(app.shows("text:/^[0-9]+:[0-9]{2}$/")).toBe(true);
});

test("the tray is opt-in and can be removed and re-enabled without changing the timer", async () => {
  const app = await start();
  await app.waitFor("id:tray-toggle");
  if (app.shows("Web")) {
    expect(app.shows("浏览器不支持系统托盘，可在此页面操作计时器。")).toBe(true);
    expect(app.enabled("id:tray-toggle")).toBe(false);
    expect(app.shows("id:tray-hide")).toBe(false);
    return;
  }
  expect(app.shows("label:启用托盘")).toBe(true);
  expect(app.enabled("id:tray-hide")).toBe(false);
  await app.press("id:tray-toggle");
  await app.waitFor("label:关闭托盘");
  expect(app.enabled("id:tray-hide")).toBe(true);
  await app.press("id:tray-clock");
  await app.waitFor("label:继续计时");
  await app.press("id:tray-toggle");
  await app.waitFor("label:启用托盘");
  expect(app.enabled("id:tray-hide")).toBe(false);
  await app.press("id:tray-toggle");
  await app.waitFor("label:关闭托盘");
  expect(app.shows("已暂停")).toBe(true);
  await app.press("id:tray-clock");
  await app.waitFor("label:暂停计时");
  await app.press("id:tray-hide");
  const main = app.window("main");
  await app.waitUntil(() => main.state()?.visible === false);
  await app.waitUntil(() => main.state()?.visible === true, { timeout: 8000 });
  // Closing the last native window also disconnects the Windows test driver.
  // Assert quit on the headless engine, which stays available after close.
  try {
    await app.reopen();
  } catch (error) {
    if (error instanceof Error && error.message.includes("headless only")) return;
    throw error;
  }
  await main.pressClose();
  await app.waitUntil(() => app.quit());
}, 20000);
