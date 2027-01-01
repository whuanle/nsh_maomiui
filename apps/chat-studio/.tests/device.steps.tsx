import { test, open, expect } from "nsh/test";

test("Apple model, contextual chat and approved desktop tools", async () => {
  const app = await open("../App.tsx", { width: 1200, height: 820, reducedMotion: true });
  const send = async (text: string, tag: string, approval = false) => {
    await app.type("id:chat-input", text);
    const start = Date.now();
    await app.press("id:chat-send");
    if (approval) {
      await app.waitFor("id:chat-approve", { timeout: 45000 });
      if (tag === "chart") {
        expect(app.texts("id:approval-preview").join("").includes("最近七天")).toBe(true);
        await app.screenshot("approval.png");
      }
      await app.press("id:chat-approve");
    }
    await app.waitUntil(() => app.shows("id:timing") || app.shows("执行失败") || app.shows("未完成"), { timeout: 95000 });
    console.log("TRIAL", tag, Date.now() - start, app.texts("id:timing"));
    expect(app.shows("id:timing")).toBe(true);
    await app.screenshot(tag + ".png");
  };
  await app.wait(350);
  await app.screenshot("home.png");
  await app.type("id:chat-input", "离线草稿");
  await app.press("id:connection");
  await app.screenshot("models.png");
  await app.press("id:use-apple");
  await app.waitFor("Apple 本机");
  expect(app.value("id:chat-input")).toBe("");
  await send("记住这个测试项目叫青松。仅回复项目名。", "chat");
  await send("刚才说的测试项目叫什么？用一句话回答。", "context");
  const response = () => app.texts().slice(app.texts().lastIndexOf("Maomi") + 1).join("");
  expect(response().includes("青松")).toBe(true);
  await app.press("id:new-chat");
  await app.press("id:mode");
  await send("哪些指标异常？", "today");
  expect(response().includes("2.70%")).toBe(true);
  await send("最近七天呢？", "week");
  expect(response().includes("1.61%")).toBe(true);
  await send("在当前仪表盘添加最近七天的错误率趋势图", "chart", true);
  expect(app.shows("最近七天错误率趋势")).toBe(true);
  expect(app.shows("草稿 v2")).toBe(true);
  await app.press("id:theme");
  await app.wait(350);
  await app.screenshot("dark.png");
  await send("撤销上次修改", "undo", true);
  expect(app.shows("id:chart")).toBe(false);
  expect(app.shows("草稿 v3")).toBe(true);
  await app.press("id:ask-action");
  await app.waitFor("id:chat-deny", { timeout: 45000 });
  await app.press("id:chat-deny");
  await app.waitFor("已拒绝");
  expect(app.shows("草稿 v3")).toBe(true);
  await app.type("id:chat-input", "哪些指标异常？");
  await app.press("id:chat-send");
  await app.press("id:chat-send");
  await app.waitFor("已停止");
  await app.press("id:chat-conversation-1");
  await app.waitUntil(() => app.value("id:chat-input") === "离线草稿");
}, 420000);

test("streamed weekly report, stop, and a folded device conversation", async () => {
  const app = await open("../App.tsx", { width: 1200, height: 820, reducedMotion: true });
  await app.press("id:enable");
  await app.press("id:ask-report");
  await app.waitFor("正在回答", { timeout: 45000 });
  await app.wait(450);
  await app.screenshot("streaming.png");
  await app.waitFor("id:timing", { timeout: 50000 });
  console.log("TRIAL report", app.texts("id:timing"));
  expect(app.texts("id:timing").join("").endsWith("·   1 段")).toBe(false);
  await app.screenshot("report.png");
  await app.press("id:new-chat");
  await app.press("id:ask-report");
  await app.waitFor("正在回答", { timeout: 45000 });
  await app.press("id:chat-send");
  await app.waitFor("已停止");
  await app.press("id:new-chat");
  await app.press("id:float");
  await app.press("id:bubble");
  await app.type("id:chat-input", "最近七天呢？");
  await app.press("id:ask-inspect");
  await app.press("id:fold");
  await app.waitFor("回答就绪", { timeout: 65000 });
  await app.press("id:bubble");
  expect(app.value("id:chat-input")).toBe("最近七天呢？");
  expect(app.texts().join("").includes("2.70%")).toBe(true);
  await app.window("chat-float").screenshot("floating.png");
  await app.press("id:dock");
  await app.press("id:chat-send");
  await app.waitFor("id:timing", { timeout: 65000 });
  expect(app.texts().join("").includes("1.61%")).toBe(true);
}, 240000);
