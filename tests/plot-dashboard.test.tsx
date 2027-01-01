import { expect, open, test } from "nsh/test";

const openDashboard = () => open("../cases/plot-studio-case.tsx", {
  width: 1120, height: 830, platform: "windows", reducedMotion: true,
});

test("a drilled date and ranked region align revenue, weekly and annual totals and CSV rows", async () => {
  const app = await openDashboard();
  expect(app.shows("同比 +13.2%")).toBe(true);
  expect(app.shows("周环比 +26.5%")).toBe(true);
  await app.press("id:plot-yoy-line");
  await app.press("id:plot-trend");
  await app.waitFor("销售明细 · 3");
  expect(app.shows("71,317")).toBe(true);
  await app.press("id:plot-isolate");
  await app.waitFor("11,174");
  expect(app.shows("9,849")).toBe(true);
  expect(app.shows("同比 +13.5%")).toBe(true);
  expect(app.shows("周环比 +43.2%")).toBe(true);
  await app.press("id:plot-export-sales-toggle");
  await app.waitFor("id:plot-export-sales-text");
  const exportText = () => app.texts().join("\n");
  expect(exportText().split("2026-06-11").length).toBe(4);
  expect(exportText().includes("2026-06-10")).toBe(false);
  await app.press("id:plot-clear");
  await app.press("id:plot-rank-0");
  await app.waitFor("销售明细 · 7");
  expect(app.shows("22,944")).toBe(true);
  expect(app.shows("19,008")).toBe(true);
  expect(app.shows("同比 +20.7%")).toBe(true);
  expect(exportText().split("2026-06-11").length).toBe(2);
  await app.press("id:plot-rank-0");
  await app.waitFor("销售明细 · 21");
}, 45000);

test("a wall alarm stays attached to the selected gateway until acknowledged and never alters the trace", async () => {
  const app = await openDashboard();
  await app.press("id:plot-tab-wall");
  await app.press("id:plot-wall-device-3");
  await app.waitFor("GW-04 · 双向流量");
  expect(app.enabled("id:plot-wall-ack")).toBe(false);
  await app.press("id:plot-wall-spike");
  await app.press("id:plot-wall-pause");
  await app.waitFor("越限 · 112.0 MB/s");
  expect(app.enabled("id:plot-wall-spike")).toBe(false);
  const readout = () => app.accessibility("id:plot-wall-gauge")?.value?.toString();
  const frozen = readout();
  await app.wait(850);
  expect(readout()).toBe(frozen);
  await app.press("id:plot-wall-device-1");
  expect(app.enabled("id:plot-wall-ack")).toBe(false);
  await app.press("id:plot-wall-device-3");
  await app.press("id:plot-wall-ack");
  await app.waitFor("已确认 · 112.0 MB/s");
  expect(app.shows("无待处理告警")).toBe(true);
  expect(app.shows("112.0")).toBe(true);
  expect(app.enabled("id:plot-wall-ack")).toBe(false);
  await app.press("id:plot-wall-pause");
  expect(app.enabled("id:plot-wall-spike")).toBe(true);
  await app.press("id:plot-tab-sales");
  expect(app.count("id:plot-wall-wave")).toBe(0);
}, 45000);

test("the wall adapts to wide, compact and portrait layouts with live themes", async () => {
  const app = await openDashboard();
  await app.press("id:plot-tab-wall");
  await app.press("id:plot-wall-pause");
  const chart = () => app.layout("id:plot-wall-wave")!;
  const standard = chart();
  await app.press("id:plot-wall-compact");
  expect(chart().height).toBeLessThan(standard.height);
  await app.press("id:plot-theme");
  await app.setViewport(1600, 920);
  expect(standard.width).toBeLessThan(chart().width);
  await app.press("id:plot-contrast");
  expect(app.enabled("id:plot-theme")).toBe(false);
  await app.setViewport(620, 820);
  expect(chart().width).toBeLessThan(standard.width);
  expect(chart().y + chart().height).toBeLessThan(app.layout("id:plot-wall-gauge")!.y);
  expect(app.enabled("id:plot-wall-spike")).toBe(false);
}, 40000);
