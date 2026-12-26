import { expect, open, test } from "nsh/test";

const desktop = { platform: "windows", width: 1280, height: 800 } as const;
const entry = "../cases/data-surfaces-case.tsx";

async function surfaces(mode: "native" | "framework", storage: Record<string, string> = {}) {
  const app = await open(entry, { ...desktop, storage });
  if (mode === "framework") await app.press("id:framework");
  return app;
}

for (const mode of ["native", "framework"] as const) {
  test(`${mode} tree separates selection and activation, clears to null and skips disabled nodes`, async () => {
    const app = await surfaces(mode);
    const folder = "role:treeitem[工作区]";
    const order = "role:treeitem[订单]";
    expect(app.accessibility(order)?.level).toBe(2);
    expect(app.accessibility(order)?.selected).toBe(true);
    await app.press(folder);
    expect(app.accessibility(folder)?.expanded).toBe(false);
    expect(app.shows(order)).toBe(false);
    await app.keyboard.press("right");
    expect(app.accessibility(folder)?.expanded).toBe(true);
    await app.keyboard.press("right");
    expect(app.accessibility(order)?.selected).toBe(true);
    expect(app.shows("已打开 0 次")).toBe(true);
    await app.keyboard.press("enter");
    await app.keyboard.press("down");
    expect(app.accessibility("role:treeitem[概览]")?.selected).toBe(true);
    await app.keyboard.press("down");
    expect(app.accessibility("role:treeitem[设置]")?.selected).toBe(true);
    await app.keyboard.press("home");
    await app.keyboard.press("left");
    expect(app.shows(order)).toBe(false);
    expect(app.shows("已打开 1 次")).toBe(true);
    await app.press("id:clear-selection");
    expect(app.accessibility("role:tree")?.children.some(node => node.selected)).toBe(false);
    await app.press(mode === "framework" ? "id:native" : "id:framework");
    expect(app.accessibility(folder)?.expanded).toBe(false);
    expect(app.accessibility("role:tree")?.children.some(node => node.selected)).toBe(false);
  });

  test(`${mode} table exposes headers, a named row, totals and caption`, async () => {
    const app = await surfaces(mode);
    const table = app.accessibility("id:summary");
    expect(table?.role).toBe("table");
    expect(table?.name).toBe("订单汇总");
    expect(app.shows("订单汇总")).toBe(true);
    expect(table?.children.map(node => node.role)).toEqual(["rowgroup", "rowgroup", "rowgroup"]);
    const rows = table!.children.map(group => group.children[0]);
    expect(rows.map(row => row.role)).toEqual(["row", "row", "row"]);
    expect(rows[0].children.map(node => [node.role, node.name])).toEqual([["columnheader", "状态"], ["columnheader", "数量"]]);
    expect(rows[1].name).toBe("已支付");
    expect(rows[1].children.map(node => [node.role, node.name])).toEqual([["cell", "已支付"], ["cell", "11"]]);
    expect(rows[2].children[0].name).toBe("共 53 笔");
  });

  test(`${mode} list reuses keyed rows after replacement, reorder and scrolling`, async () => {
    const app = await surfaces(mode);
    const list = "id:recent-orders";
    const row = "id:recent-ORD-2026-1042";
    expect(app.shows(row + " >> text:1 · ORD-2026-1042 · Northwind Studio")).toBe(true);
    await app.press("id:refresh-history");
    const changed = row + " >> text:2 · ORD-2026-1042 · Northwind Pro";
    await app.waitFor(changed);
    expect(app.shows("1 · ORD-2026-1041 · Harbor Systems")).toBe(true);
    await app.scroll(list, 640);
    await app.waitFor("17 · ORD-2026-1026 · Studio 13");
    expect(app.shows(row)).toBe(false);
    await app.scroll(list, -640);
    await app.waitFor(changed);
    expect(app.count(row)).toBe(1);
  });
}

test("native split and panels clamp dragging, hide and show columns", async () => {
  const app = await surfaces("native");
  expect(app.layout("id:sidebar")?.width).toBe(320);
  // The native split exposes an unnamed adjustable before the table's handles.
  await app.drag("role:adjustable >> nth=0", { x: -240 });
  expect(app.layout("id:sidebar")?.width).toBe(100);
  await app.drag("role:adjustable[调整汇总高度]", { y: 100 });
  expect(app.layout("id:history-pane")?.height).toBe(200);
  await app.press("id:toggle-history");
  expect(app.shows("id:history-pane")).toBe(false);
  await app.press("id:toggle-sidebar");
  expect(app.shows("id:sidebar")).toBe(false);
  await app.press("id:toggle-sidebar");
  expect(app.layout("id:sidebar")?.width).toBe(100);
});

test("framework split and panels restore clamped dimensions and collapsed state in a fresh window", async () => {
  const app = await surfaces("framework");
  const sidebar = "role:adjustable[调整侧栏宽度]";
  const history = "role:adjustable[调整汇总高度]";
  expect(app.layout("id:sidebar")?.width).toBe(280);
  expect(app.layout("id:history-pane")?.height).toBe(260);
  await app.drag(sidebar, { x: 160 });
  expect(app.layout("id:sidebar")?.width).toBe(400);
  await app.drag(sidebar, { x: -260 });
  expect(app.layout("id:sidebar")?.width).toBe(180);
  await app.drag(history, { y: 100 });
  expect(app.layout("id:history-pane")?.height).toBe(200);
  await app.drag(history, { y: -180 });
  expect(app.layout("id:history-pane")?.height).toBe(360);
  await app.press("id:toggle-history");
  await app.press("id:toggle-sidebar");
  expect(app.shows(history)).toBe(false);
  expect(app.shows(sidebar)).toBe(false);
  expect(app.layout("id:orders-detail")?.width).toBe(1280);
  const reopened = await surfaces("framework", app.storage());
  await reopened.waitFor("id:sidebar", { state: "gone" });
  await reopened.waitFor("id:history-pane", { state: "gone" });
  await reopened.press("id:toggle-sidebar");
  await reopened.press("id:toggle-history");
  expect(reopened.layout("id:sidebar")?.width).toBe(180);
  expect(reopened.layout("id:history-pane")?.height).toBe(360);
  await reopened.press("id:preset");
  expect(reopened.layout("id:history-pane")?.height).toBe(220);
});

test("framework ignores corrupt and incompatible layout preferences", async () => {
  const app = await surfaces("framework", {
    "maomi.split.v1.case.orders": "{",
    "maomi.panels.v1.split.case.orders": '{"sizes":[360],"collapsed":[true]}',
    "maomi.panels.v1.case.history": '{"sizes":[340,-1],"collapsed":[false,true]}',
  });
  expect(app.layout("id:sidebar")?.width).toBe(280);
  expect(app.layout("id:history-pane")?.height).toBe(260);
});

test("compact split shows a single column and returns to the tree", async () => {
  const app = await open(entry, { ...desktop, width: 520 });
  await app.press("id:framework");
  expect(app.layout("id:sidebar")?.width).toBe(520);
  expect(app.shows("id:orders-detail")).toBe(false);
  await app.press("id:toggle-sidebar");
  expect(app.shows("id:sidebar")).toBe(false);
  expect(app.layout("id:orders-detail")?.width).toBe(520);
  await app.press("id:toggle-sidebar");
  expect(app.accessibility("role:treeitem[订单]")?.selected).toBe(true);
});
