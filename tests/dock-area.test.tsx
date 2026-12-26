import { expect, open, test } from "nsh/test";

const workspace = () => open("../cases/dock-area-case.tsx", { platform: "windows", width: 920, height: 540 });

test("dock tabs share the draft and reopening a closed editor keeps it", async () => {
  const app = await workspace();
  expect(app.enabled("id:restore-layout")).toBe(false);
  await app.type("id:draft", "Atlas");
  await app.press("预览");
  await app.waitFor("text:标题 · Atlas");
  await app.press("id:save-layout");
  await app.press("编辑");
  expect(app.value("id:draft")).toBe("Atlas");
  await app.press("id:toggle-editor");
  await app.waitFor("重新打开编辑");
  expect(app.shows("id:draft")).toBe(false);
  expect(app.shows("text:标题 · Atlas")).toBe(true);
  await app.press("id:toggle-editor");
  await app.waitFor("id:draft");
  expect(app.value("id:draft")).toBe("Atlas");
  await app.press("id:restore-layout");
  await app.waitFor("text:标题 · Atlas");
  expect(app.shows("id:draft")).toBe(false);
  await app.press("编辑");
  expect(app.value("id:draft")).toBe("Atlas");
});

test("restoring split panels recovers the layout but retains newer edits", async () => {
  const app = await workspace();
  await app.press("id:split");
  await app.waitFor("id:preview");
  const editor = app.layout("id:draft")!;
  const preview = app.layout("id:preview")!;
  expect(preview.x).toBeGreaterThan(editor.x + editor.width);
  await app.press("id:save-layout");
  await app.type("id:draft", "Later");
  await app.press("id:reset-layout");
  await app.waitFor("id:preview", { state: "gone" });
  await app.press("id:restore-layout");
  await app.waitFor("text:标题 · Later");
  expect(app.value("id:draft")).toBe("Later");
  expect(app.layout("id:preview")!.x).toBe(preview.x);
  expect(app.layout("id:draft")!.width).toBe(editor.width);
  await app.press("id:toggle-editor");
  await app.waitFor("重新打开编辑");
  expect(app.shows("id:draft")).toBe(false);
  expect(app.shows("text:标题 · Later")).toBe(true);
  await app.press("id:toggle-editor");
  await app.waitFor("id:draft");
  expect(app.value("id:draft")).toBe("Later");
});
