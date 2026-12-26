import { expect, open, test, type App } from "nsh/test";

const desktop = { platform: "windows", width: 1280, height: 800 } as const;

function withinPage(app: App, page: string, ids: string[]) {
  const bounds = app.layout("id:" + page)!;
  for (const id of ids) {
    const item = app.layout("id:" + id)!;
    expect(item.width).toBeGreaterThan(0);
    expect(item.x >= bounds.x && item.x + item.width <= bounds.x + bounds.width).toBe(true);
  }
}

test("a phone keeps navigation clear of system UI and scrolls to the activity panel", async () => {
  const app = await open("../App.tsx", {
    width: 320, height: 568, safeArea: { top: 32, bottom: 20, left: 8, right: 8 },
  });
  const title = app.layout("id:main-titlebar")!;
  const root = app.layout("id:app-root")!;
  // A normal desktop window also draws a one-point frame inside the viewport.
  const frame = app.shows("id:main-frame") ? 1 : 0;
  expect(title.y).toBe(32 + frame);
  expect(root.x).toBe(8 + frame);
  expect(root.width).toBe(304 - frame * 2);
  expect(root.y + root.height).toBe(548 - frame);
  withinPage(app, "overview-page", ["kpi-revenue", "kpi-orders", "overview-revenue-chart", "overview-activity"]);
  await app.scroll("id:overview-page", 1600);
  expect(app.layout("id:overview-activity")?.clipped).toBe(false);
  await app.press("id:navigation-menu");
  await app.press("id:nav-analytics");
  withinPage(app, "analytics-page", ["analytics-period", "analytics-revenue-chart", "analytics-data-table"]);
});

test("resizing switches navigation and reflows the table without losing the draft or selection", async () => {
  const app = await open("../App.tsx", desktop);
  await app.press("id:nav-orders");
  await app.type("id:orders-search", "Studio");
  await app.press("role:cell[ORD-2026-1042]");
  await app.waitFor("id:orders-edit");
  await app.press("id:toggle-sidebar");
  for (const width of [768, 390, 320]) {
    await app.setViewport(width, 640);
    expect(app.shows("id:navigation-menu")).toBe(true);
    expect(app.shows("id:nav-orders")).toBe(false);
    withinPage(app, "orders-page", ["orders-search", "orders-search-clear", "orders-refresh",
      "orders-data-table", "orders-inspector", "orders-pagination", "orders-pagination-size"]);
    const table = app.layout("id:orders-data-table")!;
    expect(app.layout("id:orders-inspector")!.y).toBeGreaterThan(table.y + table.height);
    expect(app.value("id:orders-search")).toBe("Studio");
    expect(app.shows("id:orders-edit")).toBe(true);
  }
  await app.setViewport(1280, 800);
  expect(app.shows("id:navigation-menu")).toBe(false);
  expect(app.shows("id:nav-orders")).toBe(false);
  await app.press("id:toggle-sidebar");
  expect(app.accessibility("id:nav-orders")?.selected).toBe(true);
  expect(app.layout("id:orders-inspector")!.x).toBeGreaterThan(app.layout("id:orders-data-table")!.x);
  expect(app.value("id:orders-search")).toBe("Studio");
  expect(app.shows("id:orders-edit")).toBe(true);
});

test("a change in available space reflows the chart even at a fixed window width", async () => {
  const app = await open("../App.tsx", { ...desktop, width: 920 });
  const chart = () => app.layout("id:overview-revenue-chart")!;
  const activity = () => app.layout("id:overview-activity")!;
  expect(activity().y).toBeGreaterThan(chart().y + chart().height);
  await app.press("id:toggle-sidebar");
  expect(activity().x).toBeGreaterThan(chart().x + chart().width);
  await app.setViewport(768, 390);
  await app.press("id:navigation-menu");
  await app.press("id:nav-performance");
  withinPage(app, "performance-page", ["performance-date", "performance-window", "performance-table"]);
});
