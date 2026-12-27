import { expect, open, test } from "nsh/test";

test("Android back dispatches one leave guard per gesture and consumes a veto", async () => {
  const app = await open("./android-back.fixture.tsx", { platform: "android" }).catch(error => {
    if (error instanceof Error && error.message.includes("`platform` is unsupported on --target")) return;
    throw error;
  });
  if (!app) return;
  await app.waitFor("Stay");
  await app.back();
  await app.waitFor("Attempts 1");
  await app.press("Stay");
  expect(app.shows("Discard")).toBe(true);
  await app.back();
  await app.waitFor("Attempts 2");
  await app.press("Discard");
  await app.waitFor("Order list");
  expect(app.shows("Attempts 2")).toBe(true);
});
