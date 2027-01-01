import { expect, open, test } from "nsh/test";

const start = () => open("../App.tsx", { platform: "windows", width: 1280, height: 800 });

async function macGallery({ nativeOnly = false } = {}) {
  // --target overrides the simulated OS. With a Windows probe, only AppKit reports macOS.
  const target = await open("./navigation-state.fixture.tsx", { platform: nativeOnly ? "windows" : "macos" });
  const mac = target.shows("macos");
  target.dispose();
  return mac ? open("../Gallery.tsx", { platform: "macos", width: 800, height: 600 }) : null;
}

test("one click maximizes Gallery on macOS and the next restores its original bounds", async () => {
  const app = await macGallery();
  if (!app) return;
  const main = app.window("main");
  const zoom = "id:main-titlebar-maximize";
  const original = main.state()!.bounds;
  await app.press(zoom);
  await app.waitUntil(() => main.state()?.mode === "maximized");
  expect(app.accessibility(zoom)?.name).toBe("还原");
  expect(app.shows("id:main-resize-left")).toBe(false);
  await app.press(zoom);
  await app.waitUntil(() => main.state()?.mode === "normal");
  expect(main.state()?.bounds).toEqual(original);
  expect(app.accessibility(zoom)?.name).toBe("最大化");
  expect(app.shows("id:main-resize-left")).toBe(true);
});

test("a single native click minimizes Gallery in AppKit", async () => {
  const app = await macGallery({ nativeOnly: true });
  if (!app) return;
  const main = app.window("main");
  // A stationary mouse down/up reaches windowControl without requiring a JS onPress.
  await app.drag("id:main-titlebar-minimize", { x: 0, y: 0 });
  await app.waitUntil(() => main.state()?.minimized === true);
  expect(main.state()?.visible).toBe(false);
});

test("the workbench title bar keeps navigation and editing live", async () => {
  const app = await start();
  expect(app.shows("id:main-titlebar")).toBe(true);
  await app.press("id:nav-showcase");
  await app.type("id:playground-input", "draft");
  await app.press("id:toggle-sidebar");
  expect(app.shows("id:nav-orders")).toBe(false);
  await app.press("id:toggle-sidebar");
  expect(app.shows("id:nav-orders")).toBe(true);
  await app.press("id:window-menu");
  await app.press("切换深浅色");
  expect(app.viewStyle("id:main-tint")?.backgroundColor).toBe("#1f2228ff");
  expect(app.value("id:playground-input")).toBe("draft");
  await app.press("id:playground-locale");
  await app.press("English");
  expect(app.shows("Operations workspace")).toBe(true);
  const desktop = !app.shows("id:main-fallback");
  for (const control of ["minimize", "maximize", "close"]) {
    expect(app.shows("id:main-titlebar-" + control)).toBe(desktop);
  }
  if (desktop) {
    expect(app.shows("label:Maximize")).toBe(true);
    for (const edge of ["top", "bottom", "left", "right", "topLeft", "topRight", "bottomLeft", "bottomRight"]) {
      expect(app.shows("id:main-resize-" + edge)).toBe(true);
    }
  }
});

test("high contrast and solid windows cover the native backdrop", async () => {
  const app = await start();
  await app.press("id:nav-showcase");
  if (!app.shows("id:main-fallback")) {
    expect(app.viewStyle("id:main-tint")!.opacity).toBeLessThan(1);
    await app.press("id:window-menu");
    await app.press("纯色背景");
    expect(app.viewStyle("id:main-tint")!.opacity).toBe(1);
    await app.press("id:window-menu");
    await app.press("背景模糊");
    expect(app.viewStyle("id:main-tint")!.opacity).toBeLessThan(1);
  }
  await app.press("id:playground-appearance");
  await app.press("高对比度");
  expect(app.viewStyle("id:main-tint")!.opacity).toBe(1);
  expect(app.viewStyle("id:main-tint")?.backgroundColor).toBe("#000000ff");
});

test("the transparent preview can be closed and opened again", async () => {
  const app = await start();
  await app.press("id:nav-showcase");
  await app.press("id:playground-group");
  await app.type("id:gallery-filter", "平台 · 画布与窗体");
  await app.press("role:option[平台 · 画布与窗体]");
  if (app.shows("id:main-fallback")) {
    expect(app.shows("id:window-preview-open")).toBe(false);
    return;
  }
  for (let i = 0; i < 2; i++) {
    await app.press("id:window-preview-open");
    await app.waitFor("id:preview-titlebar");
    await app.waitFor("510 × 300");
    await app.press("id:preview-resize");
    await app.waitFor("680 × 400");
    await app.press("id:preview-resize");
    await app.waitFor("510 × 300");
    expect(app.viewStyle("id:preview-tint")!.opacity).toBeLessThan(1);
    const before = app.viewStyle("id:preview-tint")!.opacity;
    await app.drag("role:adjustable[背景不透明度]", { x: -45 });
    expect(app.viewStyle("id:preview-tint")!.opacity).toBeLessThan(before);
    expect(app.viewStyle("id:preview-titlebar")!.effectiveOpacity).toBe(1);
    const inset = app.layout("id:preview-titlebar")!.x;
    await app.press("id:preview-border");
    expect(app.layout("id:preview-titlebar")!.x).not.toBe(inset);
    await app.keyboard.press("escape");
    await app.waitUntil(() => app.window("preview").state() === null);
  }
});
