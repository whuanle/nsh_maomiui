import { expect, open, test } from "nsh/test";

const appPath = "../apps/editor-studio/App.tsx";
const desktop = { width: 1180, height: 820, reducedMotion: true };
const setup = async (path = appPath) => {
  const app = await open(path, desktop);
  await app.waitFor("山谷的第一束光");
  return app;
};

test("editor app covers the editor package and shows the live page's own source", async () => {
  const app = await setup();
  for (const [name, id, symbol] of [
    ["note", "studio-note", "<RichEditor "],
    ["source", "studio-code", "<Editor "],
    ["markdown", "studio-preview", "markdown={state.doc.text()}"],
    ["html", "studio-preview", "html={state.doc.text()}"],
    ["review", "studio-review", "<DiffView "],
  ]) {
    await app.press("id:example-" + name);
    await app.waitFor("id:" + id);
    await app.press("id:editor-reference-toggle");
    await app.waitFor("id:reference-code");
    expect(app.value("id:reference-code")?.includes(symbol)).toBe(true);
    await app.press("id:editor-reference-toggle");
    await app.waitFor("id:" + id);
  }
  await app.waitFor("+6");
  await app.waitFor("−5");
  await app.press("id:review-layout");
  expect(app.accessibility("id:review-layout")?.pressed).toBe("false");
  await app.press("id:review-expand");
  await app.press("id:review-next");
  await app.press("id:studio-edit");
  expect(app.value("id:studio-code")?.includes("偏振镜")).toBe(true);
  await app.press("id:editor-guide-toggle");
  await app.waitFor("键盘快捷键");
  await app.press("id:guide-return");
  await app.waitFor("id:studio-code");
});

test("editor keeps each document's undo stack and Markdown source across preview, theme and navigation", async () => {
  const app = await setup();
  await app.press("id:example-source");
  await app.waitFor("id:studio-code");
  const before = app.value("id:studio-code")!;
  await app.type("id:studio-code", "// 注释");
  const draft = app.value("id:studio-code")!;
  expect(draft.includes("注释")).toBe(true);
  await app.press("id:example-markdown");
  await app.waitFor("id:studio-preview");
  await app.keyboard.press("mod+f");
  await app.type("id:studio-query", "山谷拍摄指南");
  await app.type("id:studio-replacement", "山谷观测日记");
  await app.press("id:studio-replace-all");
  await app.waitFor("id:studio-preview >> text:山谷观测日记");
  await app.press("id:studio-read");
  await app.press("id:editor-theme");
  await app.press("id:example-source");
  expect(app.value("id:studio-code")).toBe(draft);
  await app.press("id:studio-undo");
  expect(app.value("id:studio-code")).toBe(before);
  await app.press("id:example-markdown");
  await app.press("id:studio-edit");
  expect(app.value("id:studio-code")?.includes("# 山谷观测日记")).toBe(true);
  await app.press("id:studio-undo");
  expect(app.value("id:studio-code")?.includes("# 山谷拍摄指南")).toBe(true);
});

test("returning to an open document resumes typing at its own selection without clicking the editor", async () => {
  const app = await setup();
  await app.keyboard.press("mod+n");
  await app.type("id:studio-code", "ab");
  await app.keyboard.press("left");
  await app.press("id:editor-create");
  await app.press("id:studio-rich");
  await app.type("id:studio-note", "山谷");
  await app.keyboard.press("left");
  // Typing by selector would focus the editor and mask a missing focus handoff.
  await app.press("id:document-Untitled.ts");
  await app.keyboard.press("x");
  expect(app.value("id:studio-code")).toBe("axb");
  await app.press("id:document-Untitled.maomi");
  await app.keyboard.press("y");
  await app.waitFor("id:studio-note >> text:山y谷");
  await app.press("id:editor-guide-toggle");
  await app.press("id:guide-return");
  await app.keyboard.press("z");
  await app.waitFor("id:studio-note >> text:山yz谷");
  await app.press("id:document-Untitled.ts");
  await app.keyboard.press("mod+f");
  await app.keyboard.press("a");
  expect(app.value("id:studio-query")).toBe("a");
  expect(app.value("id:studio-code")).toBe("axb");
});

test("undo and redo compare the rich draft with its baseline, including a new edit after undo", async () => {
  const app = await setup("./editor-app.fixture.tsx");
  await app.press("id:editor-create");
  await app.press("id:studio-rich");
  await app.type("id:studio-note", "山谷");
  await app.waitFor("id:editor-dirty");
  await app.keyboard.press("mod+z");
  await app.waitUntil(() => !app.shows("id:editor-dirty"));
  await app.press("id:studio-redo");
  await app.waitFor("id:studio-note >> text:山谷");
  await app.waitFor("id:editor-dirty");
  await app.press("id:studio-save");
  await app.waitFor("已保存并核对");
  await app.press("id:studio-undo");
  await app.waitFor("id:editor-dirty");
  await app.press("id:studio-redo");
  await app.waitUntil(() => !app.shows("id:editor-dirty"));
  await app.press("id:studio-undo");
  await app.waitFor("id:editor-dirty");
  await app.keyboard.press("x");
  await app.waitFor("id:studio-note >> text:x");
  await app.waitFor("id:editor-dirty");
});

test("copying and pasting a selection between source documents preserves Chinese text and line breaks", async () => {
  const app = await setup();
  const text = "// 城市 City\n// 二〇二七年";
  await app.keyboard.press("mod+n");
  await app.type("id:studio-code", text);
  await app.keyboard.press("mod+a");
  await app.keyboard.press("mod+c");
  await app.waitUntil(() => app.clipboard() === text);
  await app.keyboard.press("mod+n");
  // The test host delivers a paste event separately from its simulated key bindings.
  await app.paste("id:studio-code", { text: app.clipboard()! });
  expect(app.value("id:studio-code")).toBe(text);
  await app.keyboard.press("mod+z");
  expect(app.value("id:studio-code")).toBe("");
  await app.press("id:document-Untitled.ts");
  expect(app.value("id:studio-code")).toBe(text);
});

test("editor resizes its image without editing the note and can create a fresh note from the drawer", async () => {
  const app = await setup();
  const photo = "id:studio-embedded-image";
  await app.waitFor(photo);
  const original = app.layout(photo)!;
  await app.setViewport(500, 560);
  await app.waitUntil(() => app.layout(photo)!.width < original.width);
  const resized = app.layout(photo)!;
  expect(resized.x + resized.width <= 500).toBe(true);
  expect(Math.abs(resized.width / resized.height - original.width / original.height) < 0.01).toBe(true);
  expect(app.shows("id:editor-dirty")).toBe(false);
  await app.press("id:studio-diff");
  await app.waitFor("id:review-unchanged");
  await app.press("id:editor-rail");
  await app.press("id:editor-create");
  await app.press("id:studio-rich");
  await app.waitFor("Untitled.maomi");
  await app.type("id:studio-note", "新内容");
  await app.keyboard.press("mod+a");
  await app.press("id:studio-italic");
  expect(app.accessibility("id:studio-italic")?.pressed).toBe("true");
  await app.press("id:studio-strike");
  expect(app.accessibility("id:studio-strike")?.pressed).toBe("true");
  await app.press("id:studio-numbered");
  await app.keyboard.press("left");
  expect(app.accessibility("id:studio-numbered")?.pressed).toBe("true");
  await app.press("id:studio-diff");
  await app.waitFor("id:studio-review");
  await app.press("id:studio-edit");
  await app.waitFor("新内容");
});

test("editor avoids duplicate files, guards save targets and keeps every draft if quit is cancelled", async () => {
  const app = await setup("./editor-app.fixture.tsx");
  await app.press("id:studio-open");
  await app.waitFor("id:studio-code");
  await app.type("id:studio-code", "你好");
  const draft = app.value("id:studio-code");
  await app.keyboard.press("mod+n");
  await app.type("id:studio-code", "另一个草稿");
  await app.press("id:studio-save");
  await app.waitFor("目标文件已在编辑器中打开，请另选位置");
  expect(app.value("id:studio-code")).toBe("另一个草稿");
  await app.press("id:studio-open");
  expect(app.value("id:studio-code")).toBe(draft);
  expect(app.count("id:document-schedule.ts")).toBe(1);
  let questions = 0;
  app.onDialog(() => ++questions === 1 ? "放弃" : "取消");
  await app.press("id:check-guard");
  await app.waitFor("继续编辑");
  expect(questions).toBe(2);
  expect(app.value("id:studio-code")).toBe("另一个草稿");
  await app.press("id:document-schedule.ts");
  expect(app.value("id:studio-code")).toBe(draft);
  app.onDialog(() => "保存");
  await app.press("id:editor-more");
  await app.press("id:studio-close");
  await app.waitUntil(() => !app.shows("id:studio-close"));
  await app.press("id:studio-open");
  expect(app.value("id:studio-code")).toBe(draft);
  app.onDialog(() => "放弃");
  await app.press("id:check-guard");
  await app.waitFor("允许退出");
});

test("new documents accept the next key immediately and the desktop quit guard can veto closing", async () => {
  const app = await open(appPath, { ...desktop, platform: "macos" });
  await app.waitFor("山谷的第一束光");
  await app.keyboard.press("mod+n");
  await app.keyboard.press("x");
  expect(app.value("id:studio-code")).toBe("x");
  await app.press("id:editor-create");
  await app.press("id:studio-rich");
  await app.keyboard.press("t");
  await app.waitFor("id:studio-note >> text:t");
  // Only the engine can simulate an OS quit. Probe before sending any window events.
  try { await app.reopen(); }
  catch (error) {
    if (error instanceof Error && error.message.includes("headless only")) return;
    throw error;
  }
  app.onDialog(() => "取消");
  await app.window("main").pressClose();
  expect(app.quit()).toBe(false);
  expect(app.dialogs().length).toBe(1);
  let questions = 0;
  app.onDialog(() => ++questions === 1 ? "放弃" : "取消");
  await app.quitRequest();
  expect(questions).toBe(2);
  expect(app.quit()).toBe(false);
  app.onDialog(() => "放弃");
  await app.quitRequest();
  expect(app.quit()).toBe(true);
});

test("customizing a toolbar preserves selection and history and keeps each document's commands local", async () => {
  const app = await setup();
  await app.press("id:editor-create");
  await app.press("id:studio-rich");
  await app.type("id:studio-note", "周末");
  await app.keyboard.press("mod+a");
  await app.press("id:toolbar-configure");
  await app.waitFor("id:toolbar-labels");
  await app.press("id:toolbar-labels");
  await app.press("id:toolbar-up-bold");
  await app.press("id:toolbar-hide-italic");
  await app.press("id:toolbar-add-time");
  await app.press("id:toolbar-done");
  await app.waitUntil(() => !app.shows("id:toolbar-done"));
  expect(app.shows("id:studio-italic")).toBe(false);
  expect(app.layout("id:studio-bold")!.x < app.layout("id:studio-heading")!.x).toBe(true);
  await app.waitFor("id:studio-time >> text:插入时间");
  await app.press("id:studio-bold");
  expect(app.spanStyle("id:studio-note >> text:周末").fontWeight).toBe(700);
  await app.press("id:studio-undo");
  expect(app.spanStyle("id:studio-note >> text:周末").fontWeight).toBe(400);
  await app.keyboard.press("mod+a");
  await app.press("id:studio-time");
  expect(/\d\d:\d\d/.test(app.texts("id:studio-note").join(""))).toBe(true);
  await app.press("id:studio-undo");
  await app.waitFor("周末");
  await app.press("id:example-note");
  await app.waitFor("id:studio-time");
  await app.press("id:studio-time");
  await app.waitFor("id:editor-dirty");
  await app.press("id:document-Untitled.maomi");
  await app.waitFor("周末");
  await app.press("id:toolbar-configure");
  await app.press("id:toolbar-reset");
  await app.press("id:toolbar-done");
  await app.waitFor("id:studio-italic");
  expect(app.shows("id:studio-time")).toBe(false);
  expect(app.shows("id:studio-bold >> text:粗体")).toBe(false);
});

test("a source-only toolbar action runs on the active document and uses native undo", async () => {
  const app = await setup();
  await app.press("id:example-source");
  await app.waitFor("id:studio-code");
  const original = app.value("id:studio-code")!;
  await app.press("id:toolbar-configure");
  await app.press("id:toolbar-add-toggleComment");
  await app.press("id:toolbar-hide-indent");
  await app.press("id:toolbar-done");
  await app.waitUntil(() => !app.shows("id:toolbar-done"));
  expect(app.shows("id:studio-indent")).toBe(false);
  await app.press("id:studio-toggleComment");
  expect(app.value("id:studio-code") === original).toBe(false);
  await app.press("id:studio-undo");
  expect(app.value("id:studio-code")).toBe(original);
  await app.press("id:example-note");
  expect(app.shows("id:studio-toggleComment")).toBe(false);
  await app.press("id:example-markdown");
  await app.waitFor("id:studio-toggleComment");
  expect(app.shows("id:studio-indent")).toBe(false);
});
