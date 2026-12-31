import { expect, open, test } from "nsh/test";

const dashboard = () => open("../cases/plot-studio-case.tsx", { platform: "windows", width: 1120, height: 830 });

test("plot filters, chart press, details reset and theme share one selection", async () => {
  const app = await dashboard();
  expect(app.shows("71,317")).toBe(true);
  expect(app.shows("销售明细 · 21")).toBe(true);
  await app.hover("id:plot-trend");
  expect(app.enabled("id:plot-clear")).toBe(false);
  await app.press("id:plot-trend");
  await app.waitFor("销售明细 · 3");
  await app.press("id:plot-theme");
  expect(app.shows("销售明细 · 3")).toBe(true);
  await app.press("id:plot-clear");
  expect(app.shows("销售明细 · 21")).toBe(true);
  await app.press("id:plot-region-0");
  expect(app.shows("22,944")).toBe(true);
  expect(app.shows("销售明细 · 7")).toBe(true);
  await app.press("id:plot-trend");
  expect(app.shows("销售明细 · 1")).toBe(true);
  await app.press("id:plot-week-0");
  expect(app.shows("销售明细 · 7")).toBe(true);
  expect(app.shows("无上周数据")).toBe(true);
  const before = app.layout("id:plot-trend")!;
  await app.setViewport(620, 820);
  expect(app.layout("id:plot-trend")!.width).toBeLessThan(before.width);
});

test("monitor records raw alarms while paused and scrubs a bounded history", async () => {
  const app = await dashboard();
  await app.press("id:plot-tab-monitor");
  await app.press("id:plot-pause");
  await app.press("id:plot-rate-2000");
  await app.press("id:plot-spike");
  await app.waitFor("id:plot-inspect");
  expect(app.shows("已暂停")).toBe(true);
  await app.press("id:plot-inspect");
  await app.waitFor("112.0");
  await app.press("id:plot-late");
  await app.waitFor("text:/^1 \\/ /");
  await app.press("id:plot-zoom-5");
  await app.drag("id:plot-history", { x: -64 });
  await app.press("id:plot-replay");
  await app.waitFor("回放 2×");
  await app.press("id:plot-follow");
  await app.waitFor("跟踪中");
  await app.press("id:plot-tab-sales");
  expect(app.count("id:plot-signals")).toBe(0);
}, 70000);

test("an outage disables new packets, marks stale samples and reconnects", async () => {
  const app = await dashboard();
  await app.press("id:plot-tab-monitor");
  await app.press("id:plot-outage");
  expect(app.enabled("id:plot-spike")).toBe(false);
  await app.wait(1200);
  await app.waitFor("数据已过期");
  await app.press("id:plot-outage");
  await app.waitFor("在线");
  await app.waitFor("id:plot-gaps");
  await app.press("id:plot-pause");
  expect(app.shows("id:plot-gaps")).toBe(true);
  expect(app.enabled("id:plot-spike")).toBe(true);
}, 40000);
