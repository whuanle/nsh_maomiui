import { expect, open, test } from "nsh/test";

test("root resolves application messages after navigation", async () => {
  const app = await open("../App.tsx", { width: 1280, height: 800 });
  await app.press("id:nav-showcase");
  expect(app.shows("打开对话框")).toBe(true);
  expect(app.shows("playground.description")).toBe(false);
  await app.press("id:nav-orders");
  expect(app.shows("订单详情")).toBe(true);
});

test("settings enables save on edit and disables it after saving", async () => {
  const app = await open("../App.tsx", { width: 1280, height: 800 });
  await app.press("id:nav-settings");
  await app.press("id:settings-notifications");
  await app.press("id:settings-save");
  await app.waitFor("设置已保存");
  await expect(app.press("id:settings-save")).rejects.toMatchObject({
    code: "ERR_NSH_TEST_DISABLED",
  });
});

test("showcase opens a dialog and Escape dismisses it", async () => {
  const app = await open("../App.tsx", { width: 1280, height: 800 });
  await app.press("id:nav-showcase");
  await app.press("id:playground-dialog-entry");
  expect(app.shows("role:dialog")).toBe(true);
  await app.keyboard.press("escape");
  await app.waitUntil(() => !app.shows("role:dialog"));
  await app.press("id:playground-dialog-entry");
  await app.press("id:playground-dialog-close");
  await app.waitUntil(() => !app.shows("role:dialog"));
});

test("locale updates the current page without losing input", async () => {
  const app = await open("../App.tsx", { width: 1280, height: 800 });
  await app.press("id:nav-showcase");
  await app.type("id:playground-input", "draft-42");
  await app.press("id:playground-locale");
  await app.press("English");
  await app.waitFor("Component Playground");
  expect(app.shows("Operations workspace")).toBe(true);
  expect(app.value("id:playground-input")).toBe("draft-42");
  await app.press("id:nav-settings");
  expect(app.shows("Notifications")).toBe(true);
});
