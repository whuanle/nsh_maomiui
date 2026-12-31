import { expect, open, test } from "nsh/test";
import { createGlassMaterial } from "maomi-ui-designs/glass";

test("material patches are bounded, serializable and do not mutate another scope", () => {
  const seed = createGlassMaterial("amber");
  const local = createGlassMaterial(seed, { blur: 90, shadow: -1, duration: NaN, tint: "red" });
  expect(seed.blur).toBe(22);
  expect(local.blur).toBe(64);
  expect(local.shadow).toBe(0);
  expect(local.duration).toBe(580);
  expect(local.tint).toBe(seed.tint);
  expect(JSON.parse(JSON.stringify(local))).toEqual(local);
});

test("the gallery switches materials and scopes without losing drafts or selection", async () => {
  const app = await open("../cases/glass-studio-case.tsx", { width: 680, height: 820, reducedMotion: true });
  await app.type("id:studio-draft", "draft");
  await app.press("id:vista-night");
  await app.press("id:material-prism");
  expect(app.accessibility("id:vista-night")?.selected).toBe(true);
  await app.press("id:studio-panel-toggle");
  await app.press("id:studio-panel-toggle");
  await app.press("id:studio-single");
  await app.press("id:studio-open");
  await app.waitFor("id:studio-dialog");
  expect(app.shows("id:studio-dialog-glass")).toBe(false);
  await app.keyboard.press("escape");
  await app.press("id:studio-global");
  await app.press("id:studio-open");
  await app.waitFor("id:studio-dialog-glass");
  await app.keyboard.press("escape");
  await app.waitFor("id:studio-dialog", { state: "gone" });
  expect(app.value("id:studio-draft")).toBe("draft");
});
