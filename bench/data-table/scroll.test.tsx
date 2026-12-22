import { expect, open, test } from "nsh/test";

test("DataTable scroll bench exposes a stable visible window", async () => {
  const app = await open("./scroll.fixture.tsx", { platform: "windows", width: 1280, height: 800 });
  await app.waitFor("id:bench-table");
  await app.scroll("id:bench-table", 28000);
  await app.waitUntil(() => app.texts().join(" ").includes("of 100000"));
  expect(app.texts().join(" ")).toContain("of 100000");
});

