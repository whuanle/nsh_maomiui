import { expect, open, test } from "nsh/test";

const desktop = () => open("../App.tsx", { width: 1200, height: 820, reducedMotion: true });

test("approval is owned by the originating thread and a write is reversible", async () => {
  const app = await desktop();
  await app.type("id:chat-input", "未发送的内容");
  await app.press("id:ask-trend");
  await app.waitFor("id:chat-approve");
  await app.press("id:new-chat");
  expect(app.shows("id:chat-approve")).toBe(false);
  expect(app.value("id:chat-input")).toBe("");
  await app.press("id:board");
  expect(app.shows("草稿 v1")).toBe(true);
  await app.press("id:chat-conversation-1");
  await app.waitFor("id:chat-approve");
  expect(app.value("id:chat-input")).toBe("未发送的内容");
  await app.press("id:chat-approve");
  await app.waitFor("最近七天错误率趋势");
  await app.waitFor("id:timing");
  expect(app.shows("草稿 v2")).toBe(true);
  expect(app.shows("id:chat-retry")).toBe(false);
  await app.press("id:board-action");
  await app.waitFor("id:chat-approve");
  await app.press("id:chat-approve");
  await app.waitFor("草稿 v3");
  expect(app.shows("id:chart")).toBe(false);
  await app.waitFor("id:timing");
  expect(app.value("id:chat-input")).toBe("未发送的内容");
});

test("denial and stop never change the dashboard", async () => {
  const app = await desktop();
  await app.press("id:ask-trend");
  await app.waitFor("id:chat-deny");
  await app.press("id:chat-deny");
  await app.waitFor("已拒绝");
  await app.press("id:ask-action");
  await app.waitFor("id:chat-deny");
  await app.press("id:chat-send");
  await app.waitFor("已停止");
  expect(app.shows("id:chat-approve")).toBe(false);
  await app.press("id:board");
  expect(app.shows("草稿 v1")).toBe(true);
  expect(app.shows("id:chart")).toBe(false);
});

test("a draft follows its branch and search selects the right conversation", async () => {
  const app = await desktop();
  await app.press("id:ask-inspect");
  await app.waitFor("id:chat-retry");
  expect(app.texts().join("").includes("2.70%")).toBe(true);
  await app.press("id:chat-process");
  await app.waitFor("读取错误率样本");
  await app.press("id:chat-process");
  await app.press("[1] API 服务监控 · 最近 12 小时 · 草稿 v1");
  await app.waitFor("id:close-board");
  await app.press("id:close-board");
  await app.type("id:chat-input", "原草稿");
  await app.press("id:chat-retry");
  await app.waitFor("2 / 2");
  await app.waitFor("id:chat-branch");
  expect(app.value("id:chat-input")).toBe("");
  await app.press("id:chat-prev");
  await app.waitUntil(() => app.value("id:chat-input") === "原草稿");
  await app.press("id:chat-edit");
  expect(app.value("id:chat-input")).toBe("哪些指标异常？");
  await app.press("id:chat-cancel-edit");
  await app.press("id:chat-branch");
  await app.waitFor("3 / 3");
  await app.press("id:new-chat");
  await app.press("id:search");
  await app.type("id:filter", "异常");
  expect(app.shows("id:chat-conversation-2")).toBe(false);
  await app.press("id:chat-conversation-1");
  await app.waitFor("3 / 3");
}, 30000);

test("composer selects references, rejects unsupported files, sends attachments, and keeps IME text separate", async () => {
  const app = await desktop();
  await app.compose("id:chat-input", "pin");
  expect(app.shows("id:chat-dismiss")).toBe(false);
  await app.compose("id:chat-input", "");
  await app.type("id:chat-input", "/");
  await app.waitFor("id:chat-option-inspect");
  await app.keyboard.press("escape");
  await app.waitUntil(() => !app.shows("id:chat-dismiss"));
  await app.setViewport(990, 740);
  expect(app.shows("id:chat-dismiss")).toBe(false);
  await app.clear("id:chat-input");
  await app.type("id:chat-input", "$");
  await app.press("id:chat-option-report");
  await app.type("id:chat-input", "@");
  await app.press("id:chat-option-week");
  expect(app.value("id:chat-input")).toBe("$七天周报 @最近七天 ");
  await app.clear("id:chat-input");
  app.onPick(() => [{ name: "not-text.bin", type: "application/octet-stream", data: new Uint8Array([0, 1]) }]);
  await app.press("id:chat-add");
  await app.press("id:chat-pick-file");
  await app.waitFor("不支持此文件类型");
  await app.press("id:chat-add");
  await app.press("id:chat-candidate-file");
  await app.press("id:board");
  await app.waitFor("待发送的附件");
  await app.press("id:chat-file-remove");
  expect(app.shows("待发送的附件")).toBe(false);
  await app.press("id:chat-add");
  await app.press("id:chat-candidate-file");
  await app.press("id:chat-send");
  await app.waitFor("id:chat-retry");
  expect(app.texts().join("").includes("已在本机读取")).toBe(true);
});

test("a long Markdown reply keeps streaming while another thread is selected", async () => {
  const app = await desktop();
  await app.press("id:ask-report");
  await app.waitFor("正在回答");
  await app.press("id:new-chat");
  await app.type("id:chat-input", "另一条草稿");
  await app.press("id:chat-conversation-1");
  await app.waitFor("id:timing", { timeout: 15000 });
  await app.scroll("id:chat-timeline", -510);
  await app.waitFor("id:chat-latest");
  await app.press("id:theme");
  await app.setViewport(432, 680);
  await app.press("id:chat-latest");
  await app.waitUntil(() => !app.shows("id:chat-latest"));
  expect(app.texts().join("").includes("排查建议")).toBe(true);
  await app.press("id:show-sidebar");
  await app.press("id:chat-conversation-2");
  expect(app.value("id:chat-input")).toBe("另一条草稿");
}, 30000);

test("folded approvals and a narrow dashboard keep the same composer", async () => {
  const app = await open("../App.tsx", { platform: "windows", width: 1200, height: 820, reducedMotion: true });
  await app.press("id:float");
  await app.press("id:bubble");
  await app.type("id:chat-input", "待发送");
  await app.press("id:ask-trend");
  await app.press("id:fold");
  await app.waitFor("等待确认");
  await app.press("id:restore");
  await app.press("id:chat-deny");
  await app.waitFor("已拒绝");
  await app.setViewport(430, 670);
  await app.press("id:board");
  await app.waitFor("草稿 v1");
  await app.press("id:close-board");
  expect(app.value("id:chat-input")).toBe("待发送");
});

test("a second approval on a superseded revision cannot overwrite the shared chart", async () => {
  const app = await desktop();
  await app.press("id:ask-trend");
  await app.waitFor("id:chat-approve");
  await app.press("id:new-chat");
  await app.type("id:chat-input", "添加最近 12 小时的错误率趋势图");
  await app.submit("id:chat-input");
  await app.waitFor("id:chat-approve");
  expect(app.texts("id:approval-preview").join("").includes("12 小时")).toBe(true);
  await app.press("id:chat-conversation-1");
  await app.press("id:chat-approve");
  await app.waitFor("草稿 v2");
  await app.press("id:chat-conversation-2");
  await app.press("id:chat-approve");
  await app.waitFor("草稿已在其他会话中修改，请重新核对。");
  expect(app.shows("最近七天错误率趋势")).toBe(true);
  expect(app.shows("草稿 v2")).toBe(true);
});

test("the sixth turn compacts context without discarding the original messages", async () => {
  const app = await desktop();
  await app.press("id:mode");
  for (let i = 1; i <= 6; i++) {
    await app.type("id:chat-input", "流式输出 " + i);
    await app.submit("id:chat-input");
    await app.waitFor("id:timing");
  }
  await app.waitFor("上下文已压缩 · 原消息保留");
  await app.scroll("id:chat-timeline", -3600);
  await app.waitFor("流式输出 1");
  await app.waitFor("id:chat-latest");
}, 30000);
