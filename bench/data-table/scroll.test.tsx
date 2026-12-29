import { expect, open, test } from "nsh/test";
import { checkWindow } from "./driver";
import { gridCellID } from "../../src/framework/ui/grid-semantics";

test("frozen keyed cells rebind across a million-row virtual window", async () => {
  const app = await open("./scroll.fixture.tsx", {
    platform: "windows", width: 1280, height: 800,
    host: { params: { rows: 1_000_000, variant: "framework", semantics: true } },
  });
  const cell = (row: string, column: string) => "id:" + gridCellID({ grid: "bench-table", row, column });
  await app.waitFor(cell("1", "name"));
  await app.press("id:pin");
  expect(app.accessibility(cell("1", "status"))?.name).toBe("active");
  await app.press("id:last");
  await app.waitFor(cell("1000000", "name"));
  expect(app.accessibility(cell("1000000", "name"))?.name).toBe("Row 1000000");
  expect(app.accessibility(cell("1000000", "status"))?.name).toBe("ready");
  expect(app.count(cell("1", "status"))).toBe(0);
  await app.press("id:top");
  await app.waitFor(cell("1", "status"));
  expect(app.count(cell("1000000", "name"))).toBe(0);
}, 75000);

// Two native scroll gestures plus row checks can take over 30 s on a background Windows host.
for (const variant of ["native", "framework"]) {
  test(`DataTable ${variant} scrolls to real rows and returns`, async () => {
    const rows = 100_000;
    const app = await open("./scroll.fixture.tsx", {
      platform: "windows", width: 1280, height: 800, host: { params: { rows, variant } },
    });
    await app.waitFor("text:/^Row 1$/");
    expect(checkWindow(app, rows).start).toBe(0);
    await app.scroll("id:bench-table", 1120);
    expect(checkWindow(app, rows).start).toBeGreaterThan(0);
    await app.scroll("id:bench-table", -1120);
    expect(checkWindow(app, rows).start).toBe(0);
    await app.press("id:last");
    await app.waitFor("text:/^Row 100000$/");
    expect(checkWindow(app, rows).end).toBe(rows);
    await app.press("id:top");
    expect(checkWindow(app, rows).start).toBe(0);
  }, 75000);
}
