import { expect, open, test } from "nsh/test";
import { parseEditorToolbarLayout } from "maomi-ui-editor";

const entry = "../apps/editor-studio/App.tsx";
const desktop = { width: 1180, height: 820, reducedMotion: true };
const note = "maomi.editor.toolbar.note";
const source = "maomi.editor.toolbar.source";
const start = async (storage: Record<string, string> = {}) => {
  const app = await open(entry, { ...desktop, storage });
  await app.waitFor("山谷的第一束光");
  return app;
};

test("toolbar snapshots contain only preferences and reject invalid command identifiers", () => {
  expect(parseEditorToolbarLayout({
    order: ["time", "bold", "time"], showLabels: true, draft: "private", run: () => undefined,
  })).toEqual({ order: ["time", "bold"], showLabels: true });
  for (const input of [null, [], { order: 2 }, { order: [""] }, { order: [false] }, { showLabels: "no" }]) {
    expect(() => parseEditorToolbarLayout(input)).toThrow();
  }
});

test("toolbar choices survive a fresh launch and resetting one editor preserves the other", async () => {
  const app = await start();
  await app.press("id:toolbar-configure");
  await app.press("id:toolbar-up-bold");
  await app.press("id:toolbar-hide-italic");
  await app.press("id:toolbar-add-time");
  await app.press("id:toolbar-labels");
  await app.press("id:toolbar-done");
  await app.press("id:example-source");
  await app.press("id:toolbar-configure");
  await app.press("id:toolbar-add-toggleComment");
  await app.press("id:toolbar-hide-indent");
  await app.press("id:toolbar-done");
  await app.waitUntil(() => !!app.storage()[source] && !!app.storage()[note]);
  const stored = app.storage();
  expect(JSON.parse(stored[note])).toEqual({ version: 1, value: {
    order: ["undo", "redo", "bold", "heading", "strike", "list", "numbered", "link", "image", "table", "time"],
    showLabels: true,
  } });
  const reopened = await start(stored);
  await reopened.waitFor("id:studio-time >> text:插入时间");
  expect(reopened.shows("id:studio-italic")).toBe(false);
  expect(reopened.layout("id:studio-bold")!.x < reopened.layout("id:studio-heading")!.x).toBe(true);
  await reopened.press("id:example-source");
  await reopened.waitFor("id:studio-toggleComment");
  expect(reopened.shows("id:studio-indent")).toBe(false);
  expect(reopened.shows("id:studio-undo >> text:撤销")).toBe(false);
  await reopened.press("id:example-note");
  await reopened.press("id:toolbar-configure");
  await reopened.press("id:toolbar-reset");
  await reopened.press("id:toolbar-done");
  await reopened.waitUntil(() => !reopened.storage()[note]);
  expect(reopened.storage()[source]).toBe(stored[source]);
  const reset = await start(reopened.storage());
  await reset.waitFor("id:studio-italic");
  expect(reset.shows("id:studio-time")).toBe(false);
  await reset.press("id:example-source");
  await reset.waitFor("id:studio-toggleComment");
});

test("obsolete and duplicate IDs are safe, intentionally empty layouts keep the fixed controls", async () => {
  const saved = (order: string[]) => JSON.stringify({ version: 1, value: { order } });
  const app = await start({ [note]: saved(["retired", "time", "time"]), [source]: saved([]) });
  await app.waitFor("id:studio-time");
  expect(app.count("id:studio-time")).toBe(1);
  expect(app.shows("id:studio-undo")).toBe(false);
  await app.press("id:toolbar-configure");
  await app.waitFor("已显示  1");
  await app.press("id:toolbar-done");
  await app.press("id:example-source");
  await app.waitFor("id:studio-code");
  expect(app.shows("id:studio-undo")).toBe(false);
  expect(app.shows("id:studio-find")).toBe(true);
  await app.press("id:toolbar-configure");
  await app.waitFor("已显示  0");
  await app.press("id:toolbar-add-undo");
  await app.press("id:toolbar-done");
  await app.waitFor("id:studio-undo");
});

test("broken layouts leave defaults usable and are not overwritten until an explicit change", async () => {
  const app = await start({ [source]: JSON.stringify({ version: 1, value: { order: ["removed"] } }), [note]: "{" });
  await app.waitFor("id:studio-bold");
  await app.press("id:toolbar-configure");
  await app.waitFor("图文笔记 · 设置读取失败");
  expect(app.storage()[note]).toBe("{");
  await app.press("id:toolbar-reset");
  await app.press("id:toolbar-done");
  await app.waitUntil(() => !app.storage()[note]);
  await app.press("id:example-source");
  await app.waitFor("id:studio-indent");
  await app.press("id:toolbar-configure");
  await app.waitFor("已显示  7");
});

test("custom storage restores IDs, retries failed autosaves and removes a single profile on reset", async () => {
  const app = await open("./editor-persistence.fixture.tsx", desktop);
  await app.waitFor("id:studio-time");
  expect(app.shows("id:studio-undo")).toBe(false);
  await app.press("id:toolbar-configure");
  await app.press("id:toolbar-up-bold");
  await app.waitFor("图文笔记 · 设置保存失败");
  await app.press("id:toolbar-retry");
  await app.waitFor("图文笔记 · 设置已保存");
  await app.press("id:toolbar-done");
  await app.waitFor(note + "/bold,time");
  expect(app.storage()[note]).toBe(undefined);
  await app.press("id:toolbar-configure");
  await app.press("id:toolbar-reset");
  await app.press("id:toolbar-done");
  await app.waitFor("removed " + note);
  await app.waitFor("id:studio-undo");
});

test("a failed save remains visible after closing settings and can veto exit", async () => {
  const app = await open("./editor-persistence.fixture.tsx", desktop);
  await app.waitFor("山谷的第一束光");
  await app.press("id:example-source");
  await app.waitFor("id:studio-code");
  await app.press("id:toolbar-configure");
  await app.press("id:toolbar-hide-indent");
  await app.press("id:toolbar-done");
  await app.waitFor("id:retry-toolbar-save");
  app.onDialog(() => "取消退出");
  await app.press("id:verify-quit");
  await app.waitFor("继续编辑");
  expect(app.shows("id:studio-indent")).toBe(false);
  app.onDialog(() => "放弃设置并退出");
  await app.press("id:verify-quit");
  await app.waitFor("允许退出");
});
