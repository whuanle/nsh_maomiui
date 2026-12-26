import { expect, open, test } from "nsh/test";

const desktop = { platform: "windows", width: 1280, height: 800 } as const;
const first = "role:cell[ORD-2026-1042]";

async function orders(entry = "../App.tsx") {
  const app = await open(entry, desktop);
  await app.press("id:nav-orders");
  await app.waitFor(first);
  return app;
}

test("53 orders paginate as 25, 25, 3 and a new page size starts at page one", async () => {
  const app = await orders("../cases/application-c6-c8-case.tsx");
  expect(app.shows("1–25 / 53")).toBe(true);
  expect(app.enabled("label:上一页")).toBe(false);
  await app.press(first);
  await app.press("label:下一页");
  await app.waitFor("26–50 / 53");
  expect(app.shows("ORD-2026-1017")).toBe(true);
  expect(app.shows("id:orders-edit")).toBe(false);
  await app.press("label:下一页");
  await app.waitFor("51–53 / 53");
  expect(app.count("text:/^ORD-2026-/")).toBe(3);
  expect(app.shows("ORD-2026-0990")).toBe(true);
  expect(app.enabled("label:下一页")).toBe(false);
  await app.press("id:orders-pagination-size");
  await app.press("role:option[每页 10 条]");
  await app.waitFor("1–10 / 53");
  expect(app.shows(first)).toBe(true);
  expect(app.shows("id:orders-edit")).toBe(false);
});

test("returning to orders restores the query, sort and page", async () => {
  const app = await orders();
  await app.type("id:orders-search", "Studio");
  await app.press("id:sort:id");
  await app.press("label:下一页");
  await app.waitFor("26–50 / 50");
  await app.press("id:nav-overview");
  await app.press("id:nav-orders");
  await app.waitFor("26–50 / 50");
  expect(app.value("id:orders-search")).toBe("Studio");
  expect(app.shows("ORD-2026-1015")).toBe(true);
});

test("controlled null overrides default selection, Enter and double press each activate once", async () => {
  const app = await open("./orders-table.fixture.tsx", desktop);
  await app.keyboard.press("tab");
  await app.keyboard.press("down");
  await app.waitFor("selected 0");
  expect(app.shows("activations 0")).toBe(true);
  await app.keyboard.press("enter");
  await app.waitFor("activations 1");
  await app.press("role:cell[Beta]");
  await app.press("role:cell[Beta]");
  await app.waitFor("selected 1");
  expect(app.shows("activations 2")).toBe(true);
  await app.keyboard.press("escape");
  await app.waitFor("selected none");
  await app.keyboard.press("down");
  await app.waitFor("selected 0");
  // With no explicit rowCount, the native table includes dataStart in its default.
  await app.press("offset");
  await app.press("role:cell[Gamma]");
  await app.waitFor("selected 4");
});

test("query and status combine, empty results clear selection, reset returns to page one", async () => {
  const app = await orders();
  await app.press("label:下一页");
  await app.type("id:orders-search", "  HARBOR ");
  await app.keyboard.press("enter");
  await app.waitFor("1–1 / 1");
  await app.press("role:cell[Harbor Systems]");
  await app.press("id:orders-status-filter");
  await app.press("role:option[草稿]");
  await app.waitFor("没有匹配的订单");
  expect(app.shows("id:orders-edit")).toBe(false);
  expect(app.enabled("label:下一页")).toBe(false);
  await app.press("id:orders-search-clear");
  await app.waitFor("role:cell[草稿] >> nth=0");
  expect(app.shows(first)).toBe(false);
  await app.press("id:orders-reset");
  await app.waitFor(first);
  await app.press("label:下一页");
  await app.press("id:orders-reset");
  await app.waitFor("1–25 / 53");
  expect(app.value("id:orders-search")).toBe("");
});

test("sort applies before paging and retains selection by ID only while visible on the page", async () => {
  const app = await orders();
  const originalY = app.layout("role:cell[Atlas Workshop]")!.y;
  await app.press("role:cell[Atlas Workshop]");
  await app.press("id:sort:customer");
  await app.waitFor("role:cell[Atlas Workshop]");
  expect(app.count("text:Atlas Workshop")).toBe(2);
  expect(app.count("text:ORD-2026-1039")).toBe(2);
  expect(app.layout("role:cell[Atlas Workshop]")!.y).toBeLessThan(originalY);
  await app.press("id:sort:id");
  await app.waitFor("ORD-2026-0990");
  expect(app.shows("id:orders-edit")).toBe(false);
  await app.press("id:sort:id");
  await app.waitFor(first);
  expect(app.shows("id:orders-edit")).toBe(false);
});

test("failed requests retry, superseded results cannot win, leaving aborts pending work", async () => {
  const app = await open("./orders-adapter.tsx", desktop);
  await app.press("id:nav-orders");
  await app.waitFor("订单加载失败");
  await app.press("id:orders-refresh");
  await app.waitFor(first);
  await app.type("id:orders-search", "old");
  await app.waitFor("pending old");
  await app.clear("id:orders-search");
  await app.type("id:orders-search", "Harbor");
  await app.waitFor("1–1 / 1");
  await app.press("release old");
  await app.waitFor("returned old");
  expect(app.shows("Harbor Systems")).toBe(true);
  expect(app.shows(first)).toBe(false);
  await app.clear("id:orders-search");
  await app.type("id:orders-search", "old");
  await app.waitFor("pending old");
  await app.press("id:nav-overview");
  await app.waitFor("aborted 2");
});

test("single click selects, Enter edits, host cancel discards and double click saves across refresh", async () => {
  const app = await orders();
  await app.press(first);
  await app.waitFor("id:orders-edit");
  expect(app.shows("id:order-editor-window")).toBe(false);
  await app.keyboard.press("enter");
  await app.waitFor("id:order-editor-customer");
  expect(app.count("id:order-editor-window")).toBe(1);
  await app.type("id:order-editor-customer", " discard");
  if (app.windowIds().includes("order-editor")) {
    await app.window("order-editor").pressClose();
  } else {
    // Web mounts the window inline.
    await app.press("取消");
    await app.press("放弃");
  }
  await app.waitFor("id:order-editor-window", { state: "gone" });
  expect(app.shows("role:cell[Northwind Studio]")).toBe(true);
  await app.press("role:cell[Harbor Systems]");
  await app.press("role:cell[Harbor Systems]");
  await app.waitFor("id:order-editor-customer");
  expect(app.count("id:order-editor-window")).toBe(1);
  expect(app.value("id:order-editor-customer")).toBe("Harbor Systems");
  await app.clear("id:order-editor-customer");
  await app.type("id:order-editor-customer", "Harbor II");
  await app.press("保存");
  await app.waitFor("role:cell[Harbor II]");
  await app.press("id:orders-refresh");
  await app.waitFor("role:cell[Harbor II]");
  await app.press("id:nav-overview");
  await app.press("id:nav-orders");
  await app.waitFor("role:cell[Harbor II]");
});
