import { expect, open, test } from "nsh/test";

test("desktop, glass and fade compose on the shared core", async () => {
  const app = await open("./App.tsx", { width: 560, height: 600 });
  await app.press("id:tools-item-upper");
  await app.waitFor("  HELLO, MAOMI!  ");
  await app.press("id:inspect");
  await app.waitFor("id:details-glass");
  await app.press("id:close-result");
  await app.waitFor("id:details-glass", { state: "gone" });
  expect(app.value("id:source")).toBe("  Hello, Maomi!  ");
});
