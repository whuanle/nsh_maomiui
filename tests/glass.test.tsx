import { expect, open, test } from "nsh/test";

test("glass navigation changes the scene and the tint leaves text opaque", async () => {
  const app = await open("../cases/glass-case.tsx", { width: 390, height: 800 });
  await app.press("id:glass-night");
  await app.waitFor("21:32");
  expect(app.accessibility("id:glass-night")?.selected).toBe(true);
  const light = app.viewStyle("id:glass-panel")?.backgroundColor;
  await app.press("id:glass-dark");
  expect(app.viewStyle("id:glass-panel")?.backgroundColor).not.toBe(light);
  expect(app.viewStyle("21:32")?.effectiveOpacity).toBe(1);
  await app.press("id:glass-material");
  await app.press("role:option[不透明]");
  await app.waitFor("填充不透明度   100%");
  expect(app.shows("21:32")).toBe(true);
});

test("glass and transitions share the core theme, selected tab and reduced motion", async () => {
  const app = await open("./glass.fixture.tsx", { reducedMotion: false });
  expect(app.enabled("id:tab-C")).toBe(false);
  await app.press("id:tab-B");
  expect(app.shows("Scene A")).toBe(false);
  expect(app.shows("Scene B")).toBe(true);
  const fill = () => app.viewStyle("id:panel")?.backgroundColor;
  const normal = fill();
  await app.press("Contrast");
  expect(fill()).toBe("#000000ff");
  expect(app.shows("Scene B")).toBe(true);
  await app.press("Contrast");
  expect(fill()).toBe(normal);
});

test("sidebar and segmented navigation keep the same scene as the dock", async () => {
  const app = await open("../cases/glass-case.tsx", { width: 390, height: 800 });
  await app.press("id:glass-next");
  await app.press("id:glass-left");
  await app.waitFor("id:glass-sidebar");
  expect(app.accessibility("id:glass-noon")?.selected).toBe(true);
  await app.press("id:glass-night");
  await app.press("id:glass-bottom");
  await app.waitFor("id:glass-dock");
  expect(app.accessibility("id:glass-night")?.selected).toBe(true);
});
