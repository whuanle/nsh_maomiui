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

test("one floating toolbar changes the album and preserves the surrounding material scope", async () => {
  const app = await open("../cases/glass-studio-case.tsx", { width: 680, height: 830, reducedMotion: true });
  const field = () => app.viewStyle("id:studio-draft");
  expect(field()?.cornerRadii?.[0]).toBe(12);
  const fill = field()?.backgroundColor;
  await app.press("id:studio-more");
  await app.press("悬浮工具栏");
  await app.waitFor("id:scene-tools");
  await app.press("上一张");
  expect(app.accessibility("id:vista-sunset")?.selected).toBe(true);
  await app.press("下一张");
  expect(app.accessibility("id:vista-dawn")?.selected).toBe(true);
  await app.press("收起工具栏");
  await app.waitFor("id:scene-tools", { state: "gone" });
  await app.press("id:studio-single");
  expect(field()?.backgroundColor).not.toBe(fill);
  await app.press("id:studio-scope");
  expect(field()?.backgroundColor).toBe(fill);
});
