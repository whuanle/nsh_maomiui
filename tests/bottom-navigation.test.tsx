import { expect, open, test } from "nsh/test";

test("bottom navigation skips disabled tabs, keeps focus and respects controlled selection", async () => {
  const app = await open("./bottom-navigation.fixture.tsx", { platform: "windows", width: 360, height: 680 });
  expect(app.enabled("id:inbox")).toBe(false);
  await app.keyboard.press("tab");
  await app.keyboard.press("right");
  expect(app.shows("Page settings")).toBe(true);
  await app.keyboard.press("home");
  expect(app.accessibility("role:tab[Home]")?.selected).toBe(true);
  await app.press("Unlock");
  await app.press("id:inbox");
  expect(app.shows("Page inbox")).toBe(true);
  await app.press("Reject");
  await app.press("id:settings");
  expect(app.accessibility("id:inbox")?.selected).toBe(true);
});

test("compact workbench keeps its route through More and a change to sidebar layout", async () => {
  const app = await open("../App.tsx", { platform: "windows", width: 390, height: 820 });
  await app.waitFor("id:bottom-orders");
  const bar = app.layout("id:workbench-bottom")!;
  expect(bar.y + bar.height).toBeGreaterThan(810);
  expect(app.layout("id:bottom-orders")!.width).toBeGreaterThan(48);
  await app.press("id:bottom-orders");
  await app.waitFor("id:orders-page");
  await app.press("id:bottom-more");
  await app.press("id:bottom-showcase");
  await app.waitFor("id:component-showcase");
  expect(app.accessibility("id:bottom-more")?.selected).toBe(true);
  await app.setViewport(1100, 820);
  await app.waitFor("id:nav-showcase");
  expect(app.shows("id:workbench-bottom")).toBe(false);
  expect(app.accessibility("id:nav-showcase")?.selected).toBe(true);
});

test("bottom navigation respects unsaved settings when opening an extra page", async () => {
  const app = await open("../App.tsx", { platform: "windows", width: 390, height: 820 });
  await app.press("id:bottom-settings");
  await app.press("id:settings-notifications");
  await app.press("id:bottom-more");
  await app.press("id:bottom-performance");
  await app.press("继续编辑");
  await app.waitFor("id:settings-page");
  expect(app.accessibility("id:bottom-settings")?.selected).toBe(true);
  await app.press("id:bottom-orders");
  await app.press("放弃");
  await app.waitFor("id:orders-page");
  expect(app.accessibility("id:bottom-orders")?.selected).toBe(true);
});
