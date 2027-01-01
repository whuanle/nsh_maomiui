import { expect, test, open } from "nsh/test";

// Use only the freshly rendered demo window. Never capture the desktop or another application.
test("vision reads a label visible only in the demo screenshot, then answers a follow-up", async () => {
  const app = await open("../App.tsx", { width: 1100, height: 760, network: "live", reducedMotion: true });
  await app.waitFor("id:enable-remote");
  const data = await app.screenshot("input.png");
  await app.press("id:enable-remote");
  await app.press("id:generation");
  await app.screenshot("options.png");
  await app.drag("id:effort-slider", "id:tick-high");
  expect(app.texts("id:effort-value")[0]).toBe("高");
  await app.keyboard.press("escape");
  await app.press("id:theme");
  await app.type("id:chat-input", "帮我看看这段代码，找出可能遗漏的边界情况。");
  await app.screenshot("composer-dark.png");
  if (app.shows("id:dictate")) {
    await app.hover("id:dictate");
    await app.wait(620);
    await app.screenshot("dictate-hover.png");
    await app.hover("id:generation");
  }
  await app.press("id:generation");
  await app.waitFor("id:effort-slider");
  await app.screenshot("effort-dark.png");
  await app.press("id:models");
  await app.waitUntil(() => !app.shows("id:loading-models"), { timeout: 14000 });
  await app.hover("id:active-model");
  await app.screenshot("models-dark.png");
  await app.press("id:back-effort");
  await app.drag("id:effort-slider", "id:tick-low");
  expect(app.texts("id:effort-value")[0]).toBe("低");
  await app.setViewport(412, 720);
  await app.screenshot("options-narrow.png");
  await app.press("id:restore-settings");
  await app.keyboard.press("escape");
  await app.press("id:vision");
  await app.screenshot("vision-menu.png");
  await app.press("id:vision-high");
  await app.setViewport(1200, 830);
  await app.press("id:vision");
  await app.press("id:reset-vision");
  await app.clear("id:chat-input");
  app.onPick(() => [{ name: "demo.png", type: "image/png", data }]);
  await app.press("id:picture");
  await app.waitFor("id:chat-thumbnail", { timeout: 12000 });
  await app.type("id:chat-input", "看这张截图，逐字抄写画面中央字号最大的那句中文问候语。只回复原文。");
  await app.waitUntil(() => app.texts().some(s => s.includes("已就绪")), { timeout: 20000 });
  await app.screenshot("preview.png");
  await app.press("id:chat-preview-draft");
  await app.waitFor("id:close-preview");
  await app.screenshot("large.png");
  await app.press("id:close-preview");
  async function send(tag: string) {
    await app.press("id:chat-send");
    await app.waitUntil(() => app.shows("id:timing") || app.shows("执行失败") || app.shows("未完成"), { timeout: 115000 });
    await app.screenshot(tag + ".png");
    const reply = app.texts().slice(app.texts().lastIndexOf("Maomi") + 1).join("");
    console.log("TRIAL", tag, reply.slice(0, 180));
    expect(app.shows("id:timing")).toBe(true);
    return reply;
  }
  const text = await send("vision");
  expect(text.includes("今天想聊点什么")).toBe(true);
  await app.press("id:chat-preview-sent");
  await app.waitFor("id:close-preview");
  await app.press("id:close-preview");
  await app.type("id:chat-input", "再看刚才的图，问候语下方有几个并排的推荐卡片？分别叫什么？");
  const follow = await send("vision-follow");
  expect(follow.includes("异常指标") && follow.includes("趋势图")).toBe(true);
}, 285000);

test("changing depth for one conversation shows the remote thinking state and supports stopping", async () => {
  const app = await open("../App.tsx", { width: 1160, height: 820, network: "live" });
  await app.press("id:enable-remote");
  const initial = app.texts("id:active-effort")[0];
  expect(!!initial).toBe(true);
  await app.press("id:generation");
  await app.drag("id:effort-slider", "id:tick-high");
  await app.keyboard.press("escape");
  await app.type("id:chat-input", "比较递归和迭代两种树遍历的时间和空间开销，给出具体例子。");
  await app.press("id:chat-send");
  await app.waitFor("正在思考", { timeout: 35000 });
  await app.screenshot("thinking.png");
  if (app.shows("label:停止")) {
    await app.press("label:停止");
    await app.waitFor("已停止");
  } else await app.waitFor("id:timing", { timeout: 90000 });
  await app.press("id:new-chat");
  expect(app.shows(initial!)).toBe(true);
}, 150000);
