import { expect, open, test } from "nsh/test";
import { checkWindow } from "./driver";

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
