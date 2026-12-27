import { expect, open, test } from "nsh/test";

const start = (platform: "windows" | "android" | "ios" = "windows") =>
  open("./mobile.fixture.tsx", { width: 390, height: 780, platform });

test("action sheet dispatches an enabled action and distinguishes keyboard or button cancellation", async () => {
  const app = await start();
  await app.press("More");
  await app.waitFor("Share");
  expect(app.enabled("role:button[Remove]")).toBe(false);
  await app.press("Share");
  await app.waitFor("text:selected:share/select/0");
  await app.waitFor("Share", { state: "gone" });
  await app.press("More");
  await app.waitFor("Close");
  await app.press("Close");
  await app.waitFor("text:selected:share/cancel/1");
  await app.waitFor("Share", { state: "gone" });
  await app.press("More");
  await app.waitFor("Share");
  await app.keyboard.press("escape");
  await app.waitFor("text:selected:share/cancel/2");
});

test("bottom sheet grabber changes detent and keeps the footer available", async () => {
  const app = await start();
  await app.press("Panel");
  await app.waitFor("text:size:medium");
  await app.press("label:Resize");
  await app.waitFor("text:size:large");
  await app.press("Done");
  await app.waitFor("Done", { state: "gone" });
});

test("pull-to-refresh rejects duplicates, shows retry, and cancels disabled or unmounted work", async () => {
  const app = await start();
  await app.press("Reload");
  await app.press("Again");
  await app.waitFor("text:requests:1/0");
  await app.press("Reject");
  await app.waitFor("Unavailable");
  await app.press("Reload");
  await app.waitFor("text:requests:2/0");
  await app.press("Resolve");
  await app.waitFor("Reload");
  expect(app.shows("Unavailable")).toBe(false);
  await app.press("Again");
  await app.press("Disable");
  await app.waitFor("text:requests:3/1");
  await app.press("Again");
  expect(app.shows("text:requests:3/1")).toBe(true);
  await app.press("Disable");
  await app.press("Again");
  await app.press("Unmount");
  await app.waitFor("text:requests:4/2");
  expect(app.shows("Unavailable")).toBe(false);
});

test("touch scroll at the top starts a native refresh on Android and iOS", async () => {
  for (const platform of ["android", "ios"] as const) {
    const app = await start(platform).catch(error => {
      if (error instanceof Error && error.message.includes("`platform` is unsupported on --target")) return;
      throw error;
    });
    if (!app) continue;
    expect(app.shows("Reload")).toBe(false);
    await app.drag("New orders", { y: 240 });
    await app.waitFor("text:requests:1/0");
    await app.press("Reject");
    await app.waitFor("Unavailable");
    await app.press("Reload");
    await app.waitFor("text:requests:2/0");
    await app.press("Resolve");
    await app.waitFor("Reload", { state: "gone" });
  }
});
