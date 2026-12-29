import { expect, open, test } from "nsh/test";
import { createSemanticReader, gridCellID, parseGridCellID } from "../src/framework";

const id = (row: string, column: string) => gridCellID({ grid: "grid", row, column });

test("the unpinned grid retains native rows", async () => {
  const app = await open("./inspection-grid.fixture.tsx", { width: 720, height: 480 });
  const rows = app.accessibility("id:grid")?.children.filter(n => n.role === "row") ?? [];
  const found = rows.filter(row => row.children.some(c => c.name === "K02"));
  expect(found).toHaveLength(1);
  expect(found[0].children.map(c => c.name)).toEqual(["K02", "完成"]);
});

for (const fixed of [false, true]) {
  test("bound cell identities survive equal-text recycling, fixed=" + fixed, async () => {
    const app = await open("./inspection-grid.fixture.tsx", { width: 720, height: 480 });
    if (fixed) await app.press("id:fixed");
    function verify(key: string, value: string) {
      for (const [column, name] of [["id", key], ["state", value]]) {
        const selector = "id:" + id(key, column);
        expect(app.count(selector)).toBe(1);
        expect(app.accessibility(selector)?.name).toBe(name);
        expect(app.accessibility(selector)?.description).toContain(key);
      }
    }
    verify("K01", "草稿");
    verify("K02", "完成");
    await app.press("id:page");
    await app.waitFor("role:cell[K03]");
    expect(app.count("id:" + id("K02", "state"))).toBe(0);
    verify("K03", "完成");
    verify("K04", "草稿");
  });
}

test("identity encoding is reversible, canonical and selector safe", () => {
  const key = { grid: "a:b", row: "汉字 >> !'()*", column: "x/1%" };
  const encoded = gridCellID(key);
  expect(parseGridCellID(encoded)).toEqual(key);
  expect(encoded.includes(">>")).toBe(false);
  expect(encoded.includes("%21%27%28%29%2A")).toBe(true);
  for (const invalid of ["unbound", "maomi-cell::k:a", "maomi-cell:g:k:%", "maomi-cell:g:k:%61"]) {
    expect(parseGridCellID(invalid)).toBe(null);
  }
});

test("never combine competing, hidden or missing cells, even across windows or a partial capture", () => {
  const a = createSemanticReader();
  const b = createSemanticReader();
  const state = { id: id("K02", "state"), name: "完成" };
  const other = { id: id("K01", "state"), name: "草稿" };
  const identity = { id: id("K02", "id"), name: "K02" };
  a.capture([identity, other, state]);
  b.capture([identity, other, state]);
  const result = a.find(state.id);
  if (result.status !== "ok") throw new Error(result.status);
  expect(a.resolve(result.ref).status).toBe("ok");
  expect(b.resolve(result.ref).status).toBe("stale_ref");
  a.capture([state, other, identity, { ...state, name: "unexpected" }]);
  expect(a.row("grid", "K02", ["id", "state"]).status).toBe("ambiguous");
  expect(a.resolve(result.ref).status).toBe("stale_ref");
  a.capture([identity, other]);
  expect(a.row("grid", "K02", ["id", "state"]).status).toBe("missing");
  a.capture([{ ...state, hidden: true }]);
  expect(a.find(state.id).status).toBe("hidden");
  a.capture([state], { truncated: true });
  expect(a.find(state.id).status).toBe("incomplete");
  b.clear();
  expect(b.find(state.id).status).toBe("missing");
});
