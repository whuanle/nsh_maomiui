import { expect, open, test } from "nsh/test";

test("the floating conversation continues after folding and docks without losing the draft", async () => {
  const app = await open("../App.tsx", { platform: "windows", width: 1120, height: 810, reducedMotion: true });
  await app.type("id:chat-input", "下一条草稿");
  await app.press("id:chat-float");
  await app.waitFor("id:chat-bubble");
  expect(app.shows("id:chat-input")).toBe(false);
  await app.press("id:chat-bubble");
  await app.waitFor("id:chat-input");
  expect(app.value("id:chat-input")).toBe("下一条草稿");
  await app.press("id:validate");
  await app.press("id:chat-fold");
  await app.waitFor("正在生成");
  expect(app.shows("id:chat-input")).toBe(false);
  await app.waitFor("回答就绪");
  await app.press("id:chat-bubble");
  await app.waitFor("id:chat-retry");
  expect(app.value("id:chat-input")).toBe("下一条草稿");
  await app.press("id:chat-dock");
  await app.waitFor("id:chat-float");
  expect(app.window("maomi-chat").state()).toBe(null);
  expect(app.value("id:chat-input")).toBe("下一条草稿");
  expect(app.shows("id:chat-retry")).toBe(true);
});

test("a folded approval remains pending and can be rejected in the main window", async () => {
  const app = await open("../App.tsx", { platform: "windows", width: 1120, height: 810 });
  await app.press("id:chat-float");
  await app.press("id:chat-bubble");
  await app.press("id:edit");
  await app.waitFor("id:chat-approve");
  await app.press("id:chat-fold");
  await app.waitFor("等待确认");
  expect(app.shows("草稿 v1")).toBe(true);
  await app.press("id:chat-restore");
  await app.waitFor("id:chat-deny");
  await app.press("id:chat-deny");
  await app.waitFor("已拒绝");
  expect(app.shows("草稿 v2")).toBe(false);
});
