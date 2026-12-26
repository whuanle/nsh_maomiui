import { expect, open, test } from "nsh/test";

test("DataTable scroll bench exposes a stable visible window", async () => {
  const app = await open("./scroll.fixture.tsx", { platform: "windows", width: 1280, height: 800 });
  await app.waitFor("id:bench-table");
  const firstRow = () => {
    const label = app.texts().find(text => /^Rows [0-9]+-[0-9]+ of 100000$/.test(text));
    return Number(label?.split(" ")[1].split("-")[0] ?? -1);
  };
  await app.waitUntil(() => firstRow() === 0 && app.shows("text:/^Row 1$/"));
  await app.scroll("id:bench-table", 1120);
  await app.waitUntil(() => firstRow() > 0);
  const start = firstRow();
  expect(app.shows(`text:/^Row ${start + 1}$/`)).toBe(true);
  expect(app.shows("text:/^Row 1$/")).toBe(false);
  await app.scroll("id:bench-table", -1120);
  await app.waitUntil(() => firstRow() === 0 && app.shows("text:/^Row 1$/"));
});
