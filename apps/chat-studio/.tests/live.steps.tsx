import { expect, test, open } from "nsh/test";

// Invoked only by --preset --verify --live. Use synthetic content in an isolated workspace.
test("first-run preset streams a real answer and handles a contextual follow-up", async () => {
  const app = await open("../App.tsx", { network: "live", width: 1200, height: 820 });
  await app.press("id:connection");
  await app.waitFor("id:edit-remote-0");
  await app.screenshot("preset.png");
  await app.press("id:edit-remote-0");
  await app.screenshot("settings.png");
  await app.press("id:fetch-models");
  const wait = () => app.waitUntil(() => app.shows("id:remote-error") || app.shows("id:remote-success"), { timeout: 70000 });
  await wait();
  await app.screenshot("models.png");
  if (app.shows("id:remote-error")) console.log("TRIAL models", app.texts("id:remote-error"));
  await app.press("id:probe");
  await wait();
  await app.screenshot("test.png");
  console.log("TRIAL probe", app.texts("id:remote-success"), app.texts("id:remote-error"));
  expect(app.shows("id:remote-success")).toBe(true);
  await app.press("id:save-remote");
  await app.waitFor("id:chat-input");
  const send = async (text: string, name: string) => {
    await app.type("id:chat-input", text);
    await app.press("id:chat-send");
    await app.waitUntil(() => app.shows("id:timing") || app.shows("执行失败") || app.shows("未完成"), { timeout: 110000 });
    await app.screenshot(name + ".png");
    const reply = app.texts().slice(app.texts().lastIndexOf("Maomi") + 1);
    console.log("TRIAL", name, app.texts("id:timing"), reply.join("").slice(0, 180));
    expect(app.shows("id:timing")).toBe(true);
    return reply.join("");
  };
  await send("请记住本次测试的项目名是青松，用一句中文简短确认。", "first");
  const reply = await send("刚才的项目叫什么？用两句话解释流式输出在这个项目中有什么用。", "follow");
  expect(reply.includes("青松")).toBe(true);
}, 345000);

test("the first-run model can use local metrics and return the tool result", async () => {
  const app = await open("../App.tsx", { network: "live", width: 1200, height: 820 });
  await app.press("id:connection");
  await app.press("id:use-remote-0");
  await app.press("id:ask-inspect");
  await app.waitUntil(() => app.shows("id:timing") || app.shows("执行失败") || app.shows("未完成"), { timeout: 110000 });
  console.log("TRIAL agent", app.texts().slice(-14).join("").slice(0, 240));
  await app.screenshot("agent.png");
  expect(app.shows("id:timing")).toBe(true);
  expect(app.texts("id:exceeded").join("").includes("11:00 1.32%")).toBe(true);
  expect(app.texts("id:exceeded").join("").includes("14:00 2.70%")).toBe(true);
  await app.press("id:chat-process");
  await app.waitFor("读取错误率样本");
  await app.screenshot("tool.png");
  await app.press("id:ask-action");
  const waitForApproval = async () => {
    await app.waitUntil(() => app.shows("id:chat-approve") || app.shows("id:timing") || app.shows("未完成") ||
      app.shows("执行失败"), { timeout: 110000 });
    console.log("TRIAL approval", app.texts().slice(-12));
    expect(app.shows("id:chat-approve")).toBe(true);
  };
  await waitForApproval();
  await app.screenshot("approval.png");
  expect(app.texts("id:approval-preview").join("").includes("最近七天")).toBe(true);
  await app.press("id:chat-approve");
  await app.waitFor("最近七天错误率趋势");
  await app.waitFor("id:timing", { timeout: 110000 });
  expect(app.shows("草稿 v2")).toBe(true);
  await app.screenshot("chart.png");
  await app.press("id:board-action");
  await waitForApproval();
  await app.press("id:chat-approve");
  await app.waitFor("草稿 v3");
  await app.waitFor("id:timing", { timeout: 110000 });
  expect(app.shows("id:chart")).toBe(false);
  await app.screenshot("undo.png");
}, 575000);

test("a long remote stream can be stopped without losing an unsent draft", async () => {
  const app = await open("../App.tsx", { network: "live", width: 1200, height: 820 });
  await app.waitFor("id:enable-remote");
  await app.screenshot("home.png");
  await app.press("id:enable-remote");
  await app.type("id:chat-input", "请写一篇 1500 字的中文科普文章，分 8 小节介绍流式输出，包含一个 TypeScript 示例。");
  await app.press("id:chat-send");
  await app.waitFor("正在回答", { timeout: 95000 });
  await app.type("id:chat-input", "下一条草稿");
  await app.screenshot("stream.png");
  await app.press("label:停止");
  await app.waitFor("已停止");
  expect(app.value("id:chat-input")).toBe("下一条草稿");
  await app.screenshot("stopped.png");
}, 120000);
