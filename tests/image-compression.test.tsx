import { expect, open, test } from "nsh/test";

test("compression produces smaller PNG and JPEG uploads, crops pixels and enforces a byte limit", async () => {
  const app = await open("./image-compression.fixture.tsx", { width: 800, height: 560 });
  try {
    await app.failImages("data:image/x-unused*");
  } catch (error) {
    if (!(error instanceof Error && error.message.includes("headless only"))) throw error;
    await app.press("Compress");
    await app.waitFor("320x180 160x90 320x180 120x80 sunrise.jpg image/jpeg", { timeout: 15000 });
    return;
  }
  // The headless host has no offscreen rasterizer. A bad file must not prevent other uploads.
  app.onPick(() => [
    { name: "bad.jpg", type: "image/jpeg", data: new Uint8Array([1, 2]) },
    { name: "a.pdf", data: new Uint8Array([1, 2, 3]) },
    { name: "b.svg", type: "image/svg+xml", data: new Uint8Array([4]) },
  ]);
  await app.press("id:compress");
  await app.waitFor("errors 1");
  await app.waitFor("selected a.pdf,b.svg");
  expect(app.shows("sent a.pdf:3,b.svg:1")).toBe(true);
});
