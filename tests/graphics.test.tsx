import { expect, open, test } from "nsh/test";

const launch = () => open("../cases/graphics-case.tsx", { platform: "windows", width: 900, height: 560 });

test("browser mode always draws Canvas with the renderer switch disabled", async () => {
  // A native --target still reports its actual OS even when headless requests Web.
  const app = await open("../cases/graphics-case.tsx", { platform: "web", width: 900, height: 560 });
  if (!app.shows("text:浏览器仅用 Canvas")) {
    expect(app.shows("text:仅用 Canvas")).toBe(true);
    return;
  }
  expect(app.shows("id:heat-canvas")).toBe(true);
  expect(app.enabled("id:canvas-only")).toBe(false);
  expect(app.shows("id:heat-shader")).toBe(false);
});

test("moving and spreading the heat source updates the active renderer and its accessible description", async () => {
  const app = await launch();
  const renderer = app.enabled("id:canvas-only") ? "id:heat-shader" : "id:heat-canvas";
  expect(app.count("id:heat-canvas") + app.count("id:heat-shader")).toBe(1);
  expect(app.accessibility(renderer)?.name).toBe("主热源在左侧，扩散半径 20%");
  await app.press("id:move-source");
  await app.press("id:widen");
  await app.waitFor("text:主热源在右侧，扩散半径 35%");
  expect(app.accessibility(renderer)?.name).toBe("主热源在右侧，扩散半径 35%");
  await app.press("id:reset");
  expect(app.accessibility(renderer)?.name).toBe("主热源在左侧，扩散半径 20%");
});

test("disabling Shader retains the field, Canvas resizes and switching back retains edits", async () => {
  const app = await launch();
  await app.press("id:move-source");
  const switchable = app.enabled("id:canvas-only");
  if (switchable) await app.press("id:canvas-only");
  await app.waitFor("id:heat-canvas");
  expect(app.shows("id:heat-shader")).toBe(false);
  expect(app.accessibility("id:heat-canvas")?.name).toBe("主热源在右侧，扩散半径 20%");
  const before = app.layout("id:heat-canvas")!;
  await app.setViewport(640, 460);
  const after = app.layout("id:heat-canvas")!;
  expect(before.width).toBeGreaterThan(after.width);
  expect(before.height).toBeGreaterThan(after.height);
  expect(after.height).toBeGreaterThan(100);
  expect(after.clipped).toBe(false);
  await app.press("id:widen");
  expect(app.accessibility("id:heat-canvas")?.name).toBe("主热源在右侧，扩散半径 35%");
  if (switchable) await app.press("id:canvas-only");
  const active = switchable ? "id:heat-shader" : "id:heat-canvas";
  expect(app.accessibility(active)?.name).toBe("主热源在右侧，扩散半径 35%");
});
