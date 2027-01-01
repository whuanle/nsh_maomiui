import { expect, open, test } from "nsh/test";

async function explorer() {
  const app = await open("../cases/plot-studio-case.tsx", { width: 1120, height: 830, platform: "windows", reducedMotion: true });
  await app.press("id:plot-tab-explore");
  await app.waitFor("id:plot-combo");
  return app;
}

test("the chart wall toggles series and grouping, brushes dates and restores a linked scale", async () => {
  const app = await explorer();
  expect(app.shows("91.1%")).toBe(true);
  expect(app.shows("中区 · 1,115 件")).toBe(true);
  await app.press("id:plot-stack");
  await app.press("id:plot-legend-speed");
  await app.waitFor("06/11 · 合格 163 · 待复检 7");
  expect(app.shows("左轴 件")).toBe(true);
  await app.press("id:plot-legend-pending");
  expect(app.enabled("id:plot-stack")).toBe(false);
  expect(app.enabled("id:plot-legend-accepted")).toBe(false);
  await app.press("id:plot-explore-reset");
  await app.drag("id:plot-combo", { x: 193 });
  await app.waitFor("06/11 – 06/13 · 3 班");
  expect(app.shows("中区 · 3 班")).toBe(true);
  expect(app.shows("中区 · 1,115 件")).toBe(false);
  await app.press("id:plot-brush-zoom");
  expect(app.enabled("id:plot-brush-zoom")).toBe(false);
  await app.press("id:plot-theme");
  expect(app.shows("06/11 – 06/13 · 3 班")).toBe(true);
  await app.press("id:plot-brush-reset");
  await app.waitFor("全部日期 · 7 班");
  await app.drag("id:plot-combo", { x: -193 });
  await app.waitFor("06/09 – 06/11 · 3 班");
  await app.scroll("id:plot-scroll", 680);
  await app.waitFor("id:plot-scatter");
  await app.press("id:plot-export-shifts-toggle");
  await app.waitFor("id:plot-export-shifts-text");
  const csv = app.texts().join("\n");
  expect(csv.includes('"hub","2026-06-11",163,7,54')).toBe(true);
  expect(csv.includes("2026-06-12")).toBe(false);
});

test("the keyboard drives a shared cursor across the combo, box and candle readings", async () => {
  const app = await explorer();
  await app.press("id:plot-combo");
  await app.keyboard.press("ArrowRight");
  await app.waitFor("定位 06/12");
  expect(app.accessibility("id:plot-box")?.value?.toString().startsWith("06/12")).toBe(true);
  expect(app.accessibility("id:plot-candles")?.value?.toString().startsWith("06/12")).toBe(true);
  await app.keyboard.press("Shift+ArrowRight");
  await app.waitFor("06/12 – 06/13 · 2 班");
  await app.keyboard.press("Escape");
  await app.waitFor("全部日期 · 7 班");
  await app.keyboard.press("End");
  await app.waitFor("定位 06/14");
  await app.keyboard.press("ArrowLeft");
  await app.keyboard.press("Enter");
  await app.waitFor("定位 06/13");
  await app.press("id:plot-area-west");
  await app.waitFor("定位 06/13");
  await app.press("id:plot-legend-accepted");
  await app.press("id:plot-legend-pending");
  expect(app.shows("右轴 m/min · 绿带 45 – 50")).toBe(true);
  expect(app.enabled("id:plot-legend-speed")).toBe(false);
});

test("selecting geographic regions and route nodes updates the production data", async () => {
  const app = await explorer();
  await app.press("id:plot-area-east");
  expect(app.shows("中区 · 1,115 件")).toBe(false);
  await app.scroll("id:plot-scroll", 470);
  await app.press("id:plot-map");
  await app.waitFor("中区 · 1,115 件");
  await app.scroll("id:plot-scroll", -470);
  await app.press("id:plot-area-south");
  await app.scroll("id:plot-scroll", 470);
  await app.press("id:plot-network");
  await app.waitFor("中区 · 1,115 件");
  await app.setViewport(610, 820);
  expect(app.layout("id:plot-network")!.y).toBeLessThan(app.layout("id:plot-map")!.y);
});

test("the top region leaves an even-odd hole through which the lower region receives activation", async () => {
  const app = await open("./plot-map.fixture.tsx", { width: 460, height: 440, platform: "windows" });
  await app.press("id:donut");
  await app.waitFor("Selected lake");
  await app.keyboard.press("ArrowRight");
  await app.keyboard.press("Enter");
  await app.waitFor("Selected island");
});
