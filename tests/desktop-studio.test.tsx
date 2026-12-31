import { expect, open, test } from "nsh/test";
const launch = () => open("../cases/desktop-studio-case.tsx", { width: 1050, height: 920, platform: "windows" });

test("local chunks pause, disconnect, retry only failures and finish under a collapsed panel", async () => {
  const app = await launch();
  await app.press("id:transfer-samples");
  await app.press("id:transfer-1-pause");
  await app.waitFor("已暂停");
  await app.press("id:transfer-network");
  await app.waitFor("传输失败");
  expect(app.enabled("id:transfer-retry")).toBe(false);
  await app.press("id:transfer-network");
  await app.press("id:transfer-retry");
  expect(app.enabled("id:transfer-retry")).toBe(false);
  await app.press("id:transfer-1-resume");
  await app.press("id:transfer-collapse");
  expect(app.shows("id:transfer-1")).toBe(false);
  await app.waitFor("已完成 3 / 3", { timeout: 16000 });
  await app.waitFor("校验通过 · 3");
  await app.press("id:transfer-collapse");
  await app.press("id:transfer-1-check");
  await app.press("id:transfer-2-check");
  await app.press("id:transfer-remove");
  await app.waitFor("已完成 1 / 1");
  await app.press("id:transfer-undo");
  await app.waitFor("已完成 3 / 3");
  expect(app.enabled("id:transfer-undo")).toBe(false);
}, 42000);

test("a failed autosave retains both drafts and recovers without triggering another submit", async () => {
  const app = await launch();
  await app.press("id:desktop-tab-1");
  await app.press("id:desktop-save-failure");
  await app.type("id:desktop-draft-0", "草稿 A");
  await app.press("id:desktop-note-1");
  await app.type("id:desktop-draft-1", "memo B");
  await app.press("id:desktop-note-0");
  await app.waitFor("重试");
  expect(app.shows("id:desktop-typing")).toBe(false);
  expect(app.value("id:desktop-draft-0")).toBe("草稿 A");
  await app.press("id:desktop-theme");
  await app.press("id:desktop-save-failure");
  await app.press("id:desktop-save");
  await app.waitFor("已保存");
  await app.press("id:desktop-note-1");
  expect(app.value("id:desktop-draft-1")).toBe("memo B");
});

test("the effect wall filters by name, replays a sample and resets without losing its filter", async () => {
  const app = await launch();
  await app.press("id:desktop-tab-2");
  await app.waitFor("text:/^36 项/");
  await app.type("id:effect-search", "battery");
  await app.waitFor("text:/^1 项/");
  await app.press("id:play-battery");
  await app.waitFor("88%");
  await app.press("id:reset-battery");
  await app.waitFor("36%");
  expect(app.value("id:effect-search")).toBe("battery");
  await app.press("id:effect-all");
  await app.waitFor("text:/^36 项/");
});
