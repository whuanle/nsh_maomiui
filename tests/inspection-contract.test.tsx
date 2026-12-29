import { expect, open, test, type App, type LayoutTreeNode } from "nsh/test";
import { createSemanticReader, gridCellID, parseGridCellID, type SemanticTarget } from "../src/framework";

// Deliberately read the rendered tree. No access to the application's store.
function renderedCells(app: App): SemanticTarget[] {
  const cells: SemanticTarget[] = [];
  function visit(nodes: LayoutTreeNode[]) {
    for (const node of nodes) {
      const id = node.testID;
      if (id && parseGridCellID(id)) {
        const name = !node.hidden && app.count("id:" + id) === 1 ? app.accessibility("id:" + id)?.name : undefined;
        cells.push({ id, name, hidden: node.hidden });
      }
      visit(node.children);
    }
  }
  visit(app.layoutTree());
  return cells;
}

async function openOrders() {
  const app = await open("../App.tsx", { platform: "windows", width: 1280, height: 800 });
  await app.waitFor("id:nav-orders");
  expect(app.count("role:tab[订单]")).toBe(1);
  await app.press("id:nav-orders");
  await app.waitFor("role:cell[ORD-2026-1039]");
  return app;
}

test("navigation and search have semantic targets", async () => {
  const app = await openOrders();
  expect(app.accessibility("id:nav-orders")?.selected).toBe(true);
  expect(app.accessibility("id:orders-search")?.name).toBe("搜索");
  expect(app.count("role:combobox[状态]")).toBe(1);
  expect(app.shows("id:orders-status-filter:value")).toBe(true);
});

test("a sort action identifies its column", async () => {
  const app = await openOrders();
  expect(app.accessibility("id:sort:id")?.name).toContain("订单");
  await app.press("id:sort:id");
  await app.waitFor("role:cell[ORD-2026-0990]");
  expect(app.accessibility("id:sort:id")?.name).toBe("按订单降序排列");
  await app.press("id:sort:id");
  await app.waitFor("role:cell[ORD-2026-1042]");
  expect(app.accessibility("id:sort:id")?.name).toBe("取消按订单排序");
  await app.press("id:sort:id");
  await app.waitFor("role:button[按订单升序排列]");
});

test("the order and status belong to the same logical row", async () => {
  const app = await openOrders();
  const grid = "orders-data-table";
  const reader = createSemanticReader();
  reader.capture(renderedCells(app));
  function verify(key: string, status: string) {
    const result = reader.row(grid, key, ["id", "status"]);
    if (result.status !== "ok") throw new Error(result.status);
    expect(result.cells.id.name).toBe(key);
    expect(result.cells.status.name).toBe(status);
  }
  verify("ORD-2026-1039", "已取消");
  verify("ORD-2026-1042", "处理中");
  const before = reader.find(gridCellID({ grid, row: "ORD-2026-1039", column: "status" }));
  if (before.status !== "ok") throw new Error(before.status);
  await app.press("id:sort:customer");
  await app.waitFor("role:cell[Atlas Workshop]");
  reader.capture(renderedCells(app));
  verify("ORD-2026-1039", "已取消");
  expect(reader.resolve(before.ref).status).toBe("stale_ref");
  await app.press("label:下一页");
  await app.waitFor("26–50 / 53");
  reader.capture(renderedCells(app));
  expect(reader.row(grid, "ORD-2026-1039", ["status"]).status).toBe("missing");
});
