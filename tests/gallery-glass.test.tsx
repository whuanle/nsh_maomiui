import { expect, open, test } from "nsh/test";

test("a global kit follows Gallery navigation and content isolation preserves an edited document", async () => {
  const app = await open("../Gallery.tsx", { platform: "windows", width: 1370, height: 990, reducedMotion: true });
  const click = (id: string) => app.press("id:" + id);
  await click("gallery-category-design");
  await click("gallery-nav-glassStudio");
  await click("material-amber");
  await click("studio-global");
  await app.waitFor("id:gallery-disable-glass");
  await click("gallery-category-charts");
  await click("gallery-nav-explorer");
  await app.waitFor("id:gallery-frame-toolbar");
  await click("plot-area-north");
  const label = () => app.texts("id:plot-volume")[0];
  expect(label().includes("北区")).toBe(true);
  await click("frame-solid");
  expect(label().includes("北区")).toBe(true);
  await click("gallery-category-layout");
  await click("gallery-nav-layout");
  await app.waitFor("id:frame-solid");
  expect(app.accessibility("id:frame-solid")?.selected).toBe(true);
  await click("gallery-category-content");
  await click("gallery-nav-editorStudio");
  await app.waitFor("id:studio-code");
  expect(app.accessibility("id:frame-paper")?.selected).toBe(true);
  await click("studio-rich");
  await app.type("id:studio-note", "玻璃下的草稿");
  for (const id of ["frame-glass", "frame-solid", "frame-paper", "gallery-disable-glass"]) {
    await click(id);
    expect(app.shows("id:studio-note >> text:玻璃下的草稿")).toBe(true);
  }
  await app.waitFor("id:gallery-frame-toolbar", { state: "gone" });
  await click("studio-undo");
  expect(app.shows("id:studio-note >> text:玻璃下的草稿")).toBe(false);
}, 40000);
