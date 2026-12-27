import { expect, open, test } from "nsh/test";
import { createDataSource, createLocalDataSource, type DataPage } from "../src/framework/runtime/data-source";

const start = () => open("./framework-suite.fixture.tsx", { width: 680, height: 740 });

test("native grid spans, scoped custom styles, templates and live theme changes", async () => {
  const app = await start();
  expect(app.layout("id:first")?.width).toBe(100);
  expect(app.layout("id:second")?.width).toBe(292);
  expect(app.layout("id:both")?.width).toBe(400);
  expect(app.shows("id:custom-content")).toBe(true);
  expect(app.shows("App/Page")).toBe(true);
  expect(app.spanStyle("text:109").color).toBe("#cc1122ff");
  await app.type("id:draft", "still here");
  await app.press("Swap");
  await app.press("Theme");
  await app.press("Swap");
  expect(app.value("id:draft")).toBe("still here");
});

test("window dialogs keep the page template and resolve on either action", async () => {
  const app = await start();
  await app.press("Ask");
  await app.waitFor("Delete?");
  expect(app.shows("dialogs=1")).toBe(true);
  await app.press("Keep");
  await app.waitFor("Kept");
  expect(app.shows("dialogs=0")).toBe(true);
  await app.press("Ask");
  await app.waitFor("Delete?");
  await app.press("Delete");
  await app.waitFor("Deleted");
});

test("grid range selection pastes only allowed columns", async () => {
  const app = await start();
  await app.waitFor("Alice");
  await app.press("Alice");
  await app.press("Paste");
  await app.waitFor("name=Alex,city=Boston");
});

test("editing a selected cell commits its field and draft", async () => {
  const app = await start();
  await app.waitFor("Alice");
  await app.press("Alice");
  await app.press("Edit");
  await app.waitFor("label:name");
  await app.keyboard.press("mod+a");
  await app.keyboard.press("x");
  await app.keyboard.press("enter");
  await app.waitFor("name=x");
});

test("late pages cannot replace filtered results and identical loads share a request", async () => {
  type Row = { id: number };
  let release!: (page: DataPage<Row>) => void;
  let stale!: AbortSignal;
  let calls = 0;
  const source = createDataSource<Row, string>({
    key: "id", filters: "",
    load({ filters, signal }) {
      calls++;
      if (filters) return { rows: [{ id: 2 }], total: 1 };
      stale = signal;
      return new Promise(resolve => { release = resolve; });
    },
  });
  const first = source.loadRange(0);
  expect(first === source.loadRange(0)).toBe(true);
  await Promise.resolve();
  await source.setFilters("B");
  expect(stale.aborted).toBe(true);
  release({ rows: [{ id: 1 }] });
  expect(await first).toBe(false);
  expect(source.rows()[0].id).toBe(2);
  await source.loadRange(0);
  expect(calls).toBe(2);
  source.dispose();
});

test("cursor append, failed page retry and updates use stable row keys", async () => {
  let failed = false;
  const source = createDataSource<{ id: string; label: string }>({
    key: "id", pageSize: 1,
    load({ cursor }) {
      if (!cursor) return { rows: [{ id: "a", label: "A" }], nextCursor: "after-a" };
      if (!failed) { failed = true; throw new Error("offline"); }
      return { rows: [{ id: "b", label: cursor }], nextCursor: null };
    },
  });
  await source.reload();
  expect(await source.loadMore()).toBe(false);
  expect(source.rows().length).toBe(1);
  expect(await source.retry()).toBe(true);
  expect(source.rows()[1].label).toBe("after-a");
  expect(source.hasMore()).toBe(false);
  source.select(["a", "a"]);
  source.update("a", value => ({ ...value, label: "NEW" }));
  expect(source.rows()[0].label).toBe("NEW");
  expect(source.selectedKeys().length).toBe(1);
});

test("local data can filter, sort by several columns and read an arbitrary page", async () => {
  const source = createLocalDataSource({
    rows: [{ id: 4, score: 5 }, { id: 2, score: 5 }, { id: 7, score: 9 }],
    key: "id", filters: 0, pageSize: 1, filter: (row, min) => row.id > min,
  });
  await source.setSort([{ key: "score", direction: "ascending" }, { key: "id", direction: "ascending" }]);
  expect(source.rows()[0].id).toBe(2);
  await source.loadRange(1);
  expect(source.rows()[0].id).toBe(4);
  await source.setFilters(4);
  expect(source.total()).toBe(1);
  expect(source.rows()[0].id).toBe(7);
});
