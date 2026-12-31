import { expect, open, test } from "nsh/test";

test("ridge light changes scenes, applies optional effects and restores the original renderer", async () => {
  const app = await open("../cases/shader-gallery-case.tsx", { platform: "windows", width: 860, height: 620 });
  const status = () => app.texts("id:shader-status")[0];
  const initial = status().split("   ·   ")[0];
  await app.waitUntil(() => status().includes("WGSL") || app.shows("id:shader-canvas"));
  const gpu = app.shows("id:shader-fill");
  if (gpu) {
    await app.waitUntil(() => status().includes("WGSL"));
    expect(app.shows("id:shader-transition")).toBe(true);
    expect(app.shows("id:shader-effect")).toBe(true);
    const note = app.texts("id:shader-note")[0];
    await app.press("id:shader-gray");
    await app.press("id:shader-screen");
    expect(app.texts("id:shader-note")[0] !== note).toBe(true);
    await app.press("id:shader-scene-1");
    expect(status().startsWith(initial)).toBe(false);
    await app.press("id:shader-fallback");
  }
  await app.waitFor("id:shader-canvas");
  expect(app.shows("id:shader-fill")).toBe(false);
  await app.press("id:shader-scene-2");
  expect(status().startsWith(initial)).toBe(false);
  expect(status()).toContain("Canvas");
  await app.press("id:shader-reset");
  expect(status().startsWith(initial)).toBe(true);
  if (gpu) await app.waitUntil(() => status().includes("WGSL"));
});
