import { expect, open, test } from "nsh/test";

const start = () => open("../cases/plot-marks-case.tsx", { platform: "windows", width: 950, height: 915 });

test("all six plot compositions share daily data, loading and empty states", async () => {
  const app = await start();
  for (const name of ["mixed", "cell", "pie", "radar", "flow", "tree"]) {
    expect(app.shows("id:marks-" + name)).toBe(true);
  }
  expect(app.shows("当日产量 421 件")).toBe(true);
  await app.press("id:marks-tue");
  await app.waitFor("当日产量 444 件");
  expect(app.shows("402")).toBe(true);
  await app.press("id:marks-empty");
  expect(app.count("无生产记录")).toBe(6);
  expect(app.enabled("id:marks-replay")).toBe(false);
  await app.press("id:marks-loading");
  expect(app.count("正在读取记录")).toBe(6);
  await app.press("id:marks-reset");
  await app.waitFor("当日产量 421 件");
  await app.press("id:marks-replay");
  expect(app.shows("358")).toBe(true);
});

test("hover updates the heatmap readout and narrow windows stack the chart cards", async () => {
  const app = await start();
  await app.hover("id:marks-cell");
  await app.waitUntil(() => !app.shows("悬停或用方向键查看读数"));
  const previous = app.layout("id:marks-cell")!.y;
  await app.setViewport(480, 820);
  expect(app.layout("id:marks-cell")!.y).toBeGreaterThan(previous);
});
