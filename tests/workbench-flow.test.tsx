import { expect, open, test } from "nsh/test";
import { dataTableReport } from "../bench/data-table/windows-results";

const desktop = { platform: "windows", width: 1280, height: 800 } as const;

test("overview refresh advances one day and updates activity, KPIs and both weekly charts", async () => {
  const app = await open("../App.tsx", desktop);
  const chart = "id:overview-revenue-chart";
  expect(app.shows("248,600")).toBe(true);
  expect(app.shows("ORD-2026-1042")).toBe(true);
  expect(app.accessibility(chart)?.name).toContain("12-15 为 24,200");
  await app.press("id:overview-refresh");
  await app.waitFor("262,970");
  expect(app.shows("ORD-2026-1042")).toBe(false);
  const rotated = [
    ["ORD-2026-1041", "已付款"],
    ["ORD-2026-1040", "已发货"],
    ["ORD-2026-1039", "已取消"],
  ];
  for (const [id, status] of rotated) {
    expect(app.shows(id)).toBe(true);
    expect(app.accessibility("id:activity-status-" + id)?.name).toBe(status);
  }
  const summary = app.accessibility(chart)?.name;
  expect(summary).toContain("12-22 为 38,570");
  expect(summary?.includes("12-15")).toBe(false);
  await app.press("id:nav-orders");
  await app.type("id:orders-search", "ORD-2026-1039");
  await app.waitFor("1–1 / 1");
  await app.waitFor("role:cell[ORD-2026-1039]");
  expect(app.shows("role:cell[已取消]")).toBe(true);
  await app.press("id:nav-analytics");
  await app.press("id:analytics-period");
  await app.press("role:option[近 7 天]");
  await app.waitFor("role:cell[38,570]");
  expect(app.shows("262,970")).toBe(true);
  expect(app.accessibility("id:analytics-revenue-chart")?.name).toBe(summary);
  await app.press("id:nav-overview");
  expect(app.shows("262,970")).toBe(true);
});

test("analytics period changes all three KPIs, the plotted series and grouped detail rows together", async () => {
  const app = await open("../App.tsx", desktop);
  await app.press("id:nav-analytics");
  for (const [days, revenue, visitors, conversion, first, amount] of [
    [30, "973,799", "69,100", "7.3%", "11-22 – 11-26", "153,330"],
    [7, "248,600", "16,786", "7.65%", "12-15", "24,200"],
    [90, "2,615,482", "191,750", "7.15%", "09-23 – 10-07", "368,686"],
  ] as const) {
    if (days !== 30) {
      await app.press("id:analytics-period");
      await app.press(`role:option[近 ${days} 天]`);
    }
    await app.waitFor(`role:cell[${first}]`);
    expect(app.shows(`role:cell[${amount}]`)).toBe(true);
    expect(app.shows(revenue)).toBe(true);
    expect(app.shows(visitors)).toBe(true);
    expect(app.shows(conversion)).toBe(true);
    expect(app.accessibility("id:analytics-revenue-chart")?.name).toContain(`近 ${days} 天收入（元），${first} 为 ${amount}`);
    const table = app.layout("id:analytics-data-table")!;
    expect(table.y + table.height).toBeLessThan(800);
  }
  await app.press("id:nav-orders");
  await app.press("id:nav-analytics");
  await app.waitFor("role:cell[368,686]");
});

test("performance shows published Windows timings and measurement limits in both locales", async () => {
  const app = await open("../App.tsx", desktop);
  const { environment, runs } = dataTableReport;
  await app.press("id:nav-performance");
  await app.waitFor("id:performance-page");
  expect(app.shows(environment.utc.slice(0, 10))).toBe(true);
  expect(app.shows(`${environment.windowRows} 行`)).toBe(true);
  expect(app.shows("Windows · 每组仅测一次")).toBe(true);
  expect(app.shows("text:/连续且唯一的整数键/")).toBe(true);
  expect(app.count("role:cell[原生]")).toBe(runs.filter((run) => run.variant === "native").length);
  expect(app.count("role:cell[框架]")).toBe(runs.filter((run) => run.variant === "framework").length);
  for (const run of runs) {
    expect(app.shows(`role:cell[${run.metrics.sortIndexMs}]`)).toBe(true);
    expect(app.shows(`role:cell[${run.metrics.readyMs}]`)).toBe(true);
  }
  await app.press("id:nav-showcase");
  await app.press("id:playground-locale");
  await app.press("role:option[English]");
  await app.press("id:nav-performance");
  await app.waitFor("DataTable performance");
  expect(app.shows("Windows · One run per configuration")).toBe(true);
  expect(app.shows("text:/consecutive, unique integer keys/")).toBe(true);
  expect(app.shows("role:cell[Framework]")).toBe(true);
});

test("performance shows an empty state without a report", async () => {
  const app = await open("./performance-empty.fixture.tsx", desktop);
  await app.press("id:nav-performance");
  await app.waitFor("id:performance-empty");
  expect(app.shows("暂无性能报告")).toBe(true);
  expect(app.shows("id:performance-table")).toBe(false);
});
