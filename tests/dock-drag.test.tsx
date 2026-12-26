import { expect, open, test } from "nsh/test";

const workspace = () => open("../cases/dock-area-case.tsx", { platform: "windows", width: 920, height: 540 });
const handle = "label:调整稿件分栏";

test("saved dock sizes restore the dragged divider and preserve later edits", async () => {
  const app = await workspace();
  await app.press("id:split");
  await app.waitFor(handle);
  const before = app.layout("id:draft")!;
  const right = app.layout("id:preview")!;
  const distance = 110;
  await app.drag(handle, { x: distance });
  // Native pointer coordinates can round. Restoring the saved geometry must be exact.
  await app.waitUntil(() => Math.abs(app.layout("id:draft")!.width - before.width - distance) <= 2);
  const resized = app.layout("id:draft")!;
  const moved = app.layout("id:preview")!;
  expect(resized.x).toBe(before.x);
  expect(Math.abs(moved.x - right.x - distance)).toBeLessThanOrEqual(2);
  await app.press("id:save-layout");
  await app.type("id:draft", "Later");
  await app.press("id:reset-layout");
  await app.waitFor(handle, { state: "gone" });
  expect(app.layout("id:draft")!.width).toBeGreaterThan(resized.width);
  await app.press("id:restore-layout");
  await app.waitFor("text:标题 · Later");
  expect(app.shows(handle)).toBe(true);
  expect(app.value("id:draft")).toBe("Later");
  expect(app.layout("id:draft")!.width).toBe(resized.width);
  expect(app.layout("id:preview")!.x).toBe(moved.x);
});

// Both native drags can take over 30 s on a background Windows host.
test("dragging the preview tab splits and rejoins the editor without losing its draft", async () => {
  const app = await workspace();
  await app.type("id:draft", "Atlas");
  const initial = app.layout("id:draft")!;
  const tab = app.layout("text:预览")!;
  expect(app.count("role:tablist")).toBe(1);
  // Drop near the right edge of the editor, below the tab strip.
  await app.drag("text:预览", {
    x: initial.x + initial.width * 0.9 - (tab.x + tab.width / 2),
    y: initial.y + 90 - (tab.y + tab.height / 2),
  });
  await app.waitFor(handle);
  expect(app.count("role:tablist")).toBe(2);
  const editor = app.layout("id:draft")!;
  expect(editor.width).toBeLessThan(initial.width);
  expect(app.layout("id:preview")!.x).toBeGreaterThan(editor.x + editor.width);
  expect(app.shows("text:标题 · Atlas")).toBe(true);

  const preview = app.layout("text:预览")!;
  await app.drag("text:预览", { x: editor.x + editor.width / 2 - (preview.x + preview.width / 2) });
  await app.waitFor(handle, { state: "gone" });
  expect(app.count("role:tablist")).toBe(1);
  expect(app.shows("text:标题 · Atlas")).toBe(true);
  expect(app.shows("id:draft")).toBe(false);
  await app.press("编辑");
  await app.waitFor("id:draft");
  expect(app.layout("id:draft")!.width).toBe(initial.width);
  expect(app.value("id:draft")).toBe("Atlas");
}, 75000);
