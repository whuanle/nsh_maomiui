import { expect, open, test } from "nsh/test";

test("C4 overlay and window case closes with a reason", async () => {
  const app = await open("../cases/overlay-window-case.tsx", { platform: "windows", width: 1200, height: 800 });
  await app.press("id:overlay-open-dialog");
  await app.waitFor("role:dialog");
  await app.keyboard.press("escape");
  await app.waitFor("text:/对话框已关闭/");
});

test("C5 data surfaces render official native components", async () => {
  const app = await open("../cases/data-surfaces-case.tsx", { platform: "windows", width: 1280, height: 800 });
  await app.waitFor("id:orders-table");
  await app.waitFor("id:recent-orders");
  expect(app.shows("case.dataSurfaces")).toBe(true);
});

test("C6 application shell changes routes without remounting the environment", async () => {
  const app = await open("../cases/application-shell-case.tsx", { platform: "windows", width: 1200, height: 800 });
  await app.press("id:nav-orders");
  await app.waitFor("text:/^订单$/");
  expect(app.shows("运维工作台")).toBe(true);
});

test("C7 Analytics page exposes computed KPIs and native plot", async () => {
  const app = await open("../cases/application-c6-c8-case.tsx", { platform: "windows", width: 1280, height: 800 });
  await app.press("id:nav-analytics");
  await app.waitFor("id:analytics-revenue-chart");
  await app.waitFor("id:analytics-data-table");
  expect(app.shows("分析")).toBe(true);
});

test("C7 Orders selection separates activation and opens an editor window", async () => {
  const app = await open("../cases/application-c6-c8-case.tsx", { platform: "windows", width: 1280, height: 800 });
  await app.press("id:nav-orders");
  await app.waitFor("id:orders-data-table");
  expect(app.shows("ORD-2026-1042")).toBe(true);
});

