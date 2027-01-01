import { expect, open, test } from "nsh/test";

const root = "http://192.168.40.42:1234";
const completion = (text: string) => ({
  headers: { "content-type": "text/event-stream" },
  body: 'data: {"choices":[{"delta":{"content":"' + text + '"},"finish_reason":"stop"}]}\n\ndata: [DONE]\n\n',
});
const network = {
  [root + "/v1/models"]: { body: { data: [{ id: "sample-4b" }, { id: "sample-8b" }, { id: "sample-8b" }] } },
  ["POST " + root + "/v1/chat/completions"]: completion("内网回复"),
  ["POST " + root + "/other/v1/chat/completions"]: completion("另一个服务"),
};

test("saved connections are separate, secrets never enter Storage and edited rooms become read-only", async () => {
  const app = await open("../App.tsx", { width: 1200, height: 820, network });
  await app.type("id:chat-input", "留在离线会话");
  await app.press("id:connection");
  await app.press("id:add-remote");
  await app.type("id:remote-name", "内网模型");
  await app.type("id:remote-address", root);
  await app.type("id:remote-key", "only-in-memory");
  expect(app.requests().length).toBe(0);
  await app.press("id:fetch-models");
  await app.waitFor("id:pick-model-0");
  expect(app.shows("id:pick-model-2")).toBe(false);
  await app.press("id:pick-model-0");
  expect(app.value("id:remote-model")).toBe("sample-4b");
  await app.press("id:probe");
  await app.waitFor("id:remote-success");
  expect(app.texts("id:remote-success").join("").includes("首字")).toBe(true);
  expect(app.requests().length).toBe(2);
  for (const req of app.requests()) {
    expect(Object.values(req.headers).includes("Bearer only-in-memory")).toBe(true);
    expect((req.body || "").includes("留在离线会话")).toBe(false);
  }
  const probe = JSON.parse(app.requests()[1].body!);
  expect(probe.messages.length).toBe(2);
  expect(probe.tools).toBe(undefined);
  expect(probe.reasoning_effort).toBe(undefined);
  expect(probe.stream).toBe(true);
  await app.press("id:save-remote");
  await app.waitFor("id:chat-input");
  const storage = app.storage();
  expect(JSON.stringify(storage).includes("only-in-memory")).toBe(false);
  expect(JSON.stringify(storage).includes("sample-4b")).toBe(true);
  expect(app.value("id:chat-input")).toBe("");
  await app.type("id:chat-input", "内网专属");
  await app.press("id:chat-send");
  await app.waitFor("内网回复");
  await app.type("id:chat-input", "草稿 A");
  await app.press("id:connection");
  await app.press("id:add-remote");
  await app.type("id:remote-address", root + "/other/v1/chat/completions/");
  await app.type("id:remote-model", "sample-8b");
  await app.press("id:save-remote");
  await app.waitFor("id:chat-input");
  expect(app.value("id:chat-input")).toBe("");
  await app.type("id:chat-input", "第二个连接");
  await app.press("id:chat-send");
  await app.waitFor("另一个服务");
  expect(app.requests().at(-1)!.body!.includes("内网专属")).toBe(false);
  expect(Object.values(app.requests().at(-1)!.headers).includes("Bearer only-in-memory")).toBe(false);
  await app.press("id:connection");
  await app.press("id:use-remote-1");
  expect(app.value("id:chat-input")).toBe("草稿 A");
  await app.press("id:connection");
  await app.press("id:edit-remote-1");
  await app.clear("id:remote-address");
  await app.type("id:remote-address", root + "/other/v1");
  expect(app.value("id:remote-key")).toBe("");
  await app.press("id:save-remote");
  await app.waitFor("id:chat-input");
  expect(app.value("id:chat-input")).toBe("");
  await app.press("id:chat-conversation-2");
  await app.waitFor("id:archived");
  expect(app.shows("内网回复")).toBe(true);
  expect(app.shows("id:chat-send")).toBe(false);
  await app.press("id:connection");
  await app.press("id:edit-remote-0");
  await app.press("id:delete-remote");
  await app.press("id:delete-remote");
  await app.waitFor("id:add-remote");
  expect(app.shows("id:edit-remote-1")).toBe(false);
  expect(JSON.stringify(app.storage()).includes("sample-4b")).toBe(false);
  expect(app.requests().length).toBe(4);
  const reopened = await open("../App.tsx", { width: 1100, height: 800, storage, network });
  await reopened.press("id:connection");
  await reopened.press("id:use-remote-0");
  await reopened.waitFor("id:remote-key");
  expect(reopened.value("id:remote-key")).toBe("");
  expect(reopened.value("id:remote-model")).toBe("sample-4b");
  expect(reopened.requests().length).toBe(0);
}, 40000);

test("invalid and public HTTP addresses are refused, model listing is optional, probes can fail or be stopped", async () => {
  const app = await open("../App.tsx", { width: 1150, height: 850, network: {
    [root + "/v1/models"]: { status: 404 },
    ["POST " + root + "/v1/chat/completions"]: { status: 401 },
    "POST https://example.com/v1/chat/completions": { open: true },
  } });
  await app.press("id:connection");
  await app.press("id:add-remote");
  for (const address of ["http://example.com", "https://token@example.com", root + "?api_key=bad", "file:///tmp/bad"]) {
    await app.type("id:remote-address", address);
    await app.press("id:fetch-models");
    await app.waitFor("id:remote-error");
    await app.clear("id:remote-address");
  }
  expect(app.requests().length).toBe(0);
  await app.type("id:remote-address", root + "/v1/");
  await app.press("id:fetch-models");
  await app.waitFor("没有获取到模型列表，可手动填写模型 ID 继续测试。");
  await app.type("id:remote-model", "manual-model");
  await app.press("id:probe");
  await app.waitFor("认证失败，请检查 API Key 和模型访问权限。");
  await app.clear("id:remote-address");
  await app.type("id:remote-address", "https://example.com");
  await app.press("id:probe");
  await app.waitFor("id:cancel-probe");
  await app.press("id:cancel-probe");
  await app.waitFor("id:probe");
  expect(app.shows("id:remote-success")).toBe(false);
  expect(app.shows("id:remote-error")).toBe(false);
  expect(Object.keys(app.storage()).length).toBe(0);
}, 30000);

test("long model lists can be filtered and the quick option survives restart", async () => {
  const routes = {
    ...network,
    [root + "/v1/models"]: { body: { data: Array.from({ length: 45 }, (_, n) => ({ id: "test-" + n })) } },
  };
  const app = await open("../App.tsx", { platform: "macos", width: 1200, height: 840, network: routes });
  await app.press("id:connection");
  await app.press("id:add-remote");
  await app.type("id:remote-address", root + "/v1/chat/completions");
  await app.press("id:fetch-models");
  await app.waitFor("id:filter-models");
  await app.type("id:filter-models", "TEST-43");
  await app.press("id:pick-model-0");
  expect(app.value("id:remote-model")).toBe("test-43");
  await app.drag("role:adjustable[思考深度]", "id:tick-high");
  await app.drag("role:adjustable[思考深度]", "id:tick-none");
  await app.press("id:probe");
  await app.waitFor("id:remote-success");
  expect(JSON.parse(app.requests().at(-1)!.body!).reasoning_effort).toBe("none");
  await app.press("id:save-remote");
  await app.waitFor("id:chat-input");
  const reopened = await open("../App.tsx", { width: 1200, height: 820, storage: app.storage(), network: routes });
  await reopened.press("id:enable-remote");
  await reopened.type("id:chat-input", "你好");
  await reopened.press("id:chat-send");
  await reopened.waitFor("内网回复");
  const body = JSON.parse(reopened.requests()[0].body!);
  expect(body.model).toBe("test-43");
  expect(body.reasoning_effort).toBe("none");
}, 20000);

test("Mac LAN failures explain the permission path and can be retried in the same conversation", async () => {
  let attempts = 0;
  const app = await open("../App.tsx", { platform: "macos", width: 1160, height: 850, network: {
    [root + "/v1/models"]: { error: "network unavailable" },
    ["POST " + root + "/v1/chat/completions"]: () => ++attempts === 1 ? { error: "offline" } : completion("恢复成功"),
  } });
  await app.press("id:connection");
  await app.press("id:add-remote");
  await app.type("id:remote-address", root);
  await app.type("id:remote-model", "sample-4b");
  await app.press("id:fetch-models");
  await app.waitFor("id:remote-error");
  expect(app.texts("id:remote-error").join("").includes("本地网络")).toBe(true);
  await app.press("id:save-remote");
  await app.waitFor("id:chat-input");
  await app.type("id:chat-input", "你好");
  await app.press("id:chat-send");
  await app.waitFor("id:chat-retry");
  expect(app.texts().join("").includes("本地网络")).toBe(true);
  await app.press("id:chat-retry");
  await app.waitFor("恢复成功");
  expect(attempts).toBe(2);
}, 25000);

test("effort, vision and drafts stay in their own chat and use the saved defaults for a new room", async () => {
  const app = await open("../App.tsx", { platform: "macos", width: 1150, height: 890, network });
  await app.press("id:connection");
  await app.press("id:add-remote");
  await app.type("id:remote-address", root);
  await app.type("id:remote-model", "multimodal");
  await app.drag("role:adjustable[思考深度]", "id:tick-low");
  await app.press("id:vision-auto");
  await app.press("id:save-remote");
  await app.waitFor("id:picture");
  await app.type("id:chat-input", "草稿");
  await app.press("id:generation");
  await app.waitFor("id:effort-slider");
  await app.drag("role:adjustable[思考深度]", "id:tick-high");
  await app.keyboard.press("escape");
  await app.press("id:vision");
  await app.press("id:vision-off");
  expect(app.value("id:chat-input")).toBe("草稿");
  expect(app.shows("id:picture")).toBe(false);
  await app.press("id:chat-send");
  await app.waitFor("id:timing");
  expect(JSON.parse(app.requests().at(-1)!.body!).reasoning_effort).toBe("high");
  await app.press("id:new-chat");
  await app.waitFor("id:picture");
  expect(app.texts("id:active-effort")[0]).toBe("低");
  await app.press("id:chat-conversation-2");
  expect(app.texts("id:active-effort")[0]).toBe("高");
  await app.press("id:generation");
  await app.press("id:restore-settings");
  await app.keyboard.press("escape");
  await app.press("id:vision");
  await app.press("id:reset-vision");
  expect(app.shows("id:picture")).toBe(true);
  const restored = await open("../App.tsx", { width: 1100, height: 820, storage: app.storage(), network });
  await restored.press("id:enable-remote");
  await restored.waitFor("id:picture");
  expect(restored.texts("id:active-effort")[0]).toBe("低");
  expect(restored.requests().length).toBe(0);
}, 35000);

test("old quick profiles migrate and image validation is local", async () => {
  const legacy = { id: "legacy", label: "旧连接", model: "sample", endpoint: root + "/v1/chat/completions", quick: true };
  const app = await open("../App.tsx", { width: 1190, height: 820, network, storage: {
    "maomi.chat.remotes.v1": JSON.stringify([legacy]),
  } });
  await app.press("id:enable-remote");
  expect(app.texts("id:active-effort")[0]).toBe("快速");
  await app.press("id:chat-add");
  expect(app.shows("id:chat-pick-image")).toBe(false);
  const invalid = { name: "bad.png", type: "image/png", data: new Uint8Array([0, 1, 2]) };
  app.onPick(() => [invalid]);
  await app.press("id:chat-pick-file");
  await app.waitFor("请先在输入框的模型设置中开启视觉输入");
  await app.press("id:vision");
  await app.press("id:vision-high");
  app.onPick(() => [{ name: "big.txt", type: "text/plain", data: new Uint8Array(32769) }]);
  await app.press("id:chat-add");
  await app.press("id:chat-pick-file");
  await app.waitFor("文本附件不能超过 32 KiB");
  app.onPick(() => [invalid]);
  await app.press("id:picture");
  await app.waitFor("id:chat-upload-retry");
  await app.press("id:chat-file-remove");
  await app.waitUntil(() => !app.shows("id:chat-upload-retry"));
  expect(app.requests().length).toBe(0);
}, 26000);

test("composer popovers keep layout stable, filter the live catalog and isolate sibling models", async () => {
  const service = { id: "lan", label: "工作站", model: "sample-4b", endpoint: root + "/v1/chat/completions",
    effort: "none", vision: "auto" };
  const storage = { "maomi.chat.remotes.v1": JSON.stringify([service]) };
  const app = await open("../App.tsx", { platform: "macos", width: 1080, height: 790, storage, network: {
    ...network,
    [root + "/v1/models"]: { body: { data: Array.from({ length: 18 }, (_, i) => ({ id: "sample-" + i + "b" })) } },
  } });
  await app.press("id:enable-remote");
  await app.type("id:chat-input", "只留在第一个模型");
  const before = app.layout("id:chat-input");
  await app.press("id:generation");
  await app.waitFor("id:effort-value");
  expect(app.layout("id:chat-input")!.y).toBe(before!.y);
  expect(app.layout("id:model-popover")!.width).toBe(254);
  expect(app.requests().length).toBe(0);
  await app.press("id:models");
  await app.waitFor("id:quick-model-0");
  await app.waitFor("id:open-search");
  expect(app.requests().length).toBe(1);
  expect(app.accessibility("id:quick-model-0")?.checked).toBe("true");
  await app.press("id:open-search");
  await app.type("id:quick-filter", "SAMPLE-17B");
  await app.waitUntil(() => !app.shows("id:quick-model-1"));
  await app.press("id:quick-model-0");
  await app.waitFor("sample-17b");
  expect(app.value("id:chat-input")).toBe("");
  expect(app.storage()["maomi.chat.remotes.v1"]).toBe(storage["maomi.chat.remotes.v1"]);
  await app.type("id:chat-input", "第二个模型");
  await app.press("id:chat-send");
  await app.waitFor("内网回复");
  const post = app.requests().at(-1)!.body!;
  expect(JSON.parse(post).model).toBe("sample-17b");
  expect(post.includes("只留在第一个模型")).toBe(false);
  await app.press("id:generation");
  await app.waitFor("id:models");
  await app.press("id:models");
  await app.waitFor("id:quick-model-1");
  await app.press("id:quick-model-1");
  await app.waitUntil(() => app.value("id:chat-input") === "只留在第一个模型");
  await app.press("id:connection");
  await app.press("id:edit-remote-0");
  await app.press("id:delete-remote");
  await app.press("id:delete-remote");
  await app.press("id:close-models");
  await app.press("id:chat-conversation-3");
  expect(app.shows("id:archived")).toBe(true);
}, 42000);

test("narrow composer keeps send visible, wraps a draft and retains manual connections without a catalog", async () => {
  const storage = { "maomi.chat.remotes.v1": JSON.stringify([{ id: "lan", label: "迭代一", model: "sample-4b",
    endpoint: root + "/v1/chat/completions", effort: "high", vision: "auto" }]) };
  const app = await open("../App.tsx", { platform: "macos", width: 1080, height: 770, storage,
    network: { [root + "/v1/models"]: { status: 404 } } });
  await app.press("id:enable-remote");
  await app.setViewport(400, 610);
  const initial = app.layout("id:chat-input")!;
  const send = app.layout("id:chat-send")!;
  expect(send.x + send.width <= 400).toBe(true);
  await app.paste("id:chat-input", { text: "请帮我归纳这段话。".repeat(16) });
  await app.waitUntil(() => app.layout("id:chat-input")!.height > initial.height);
  await app.press("id:generation");
  await app.waitFor("id:effort-slider");
  expect(app.layout("id:model-popover")!.x >= 0).toBe(true);
  await app.press("id:models");
  await app.waitFor("id:model-list-error");
  expect(app.shows("id:quick-model-0")).toBe(true);
  await app.press("id:manage-connections");
  await app.waitFor("id:add-remote");
  await app.press("id:close-models");
  await app.clear("id:chat-input");
  await app.waitUntil(() => app.layout("id:chat-input")!.height === initial.height);
}, 28000);
