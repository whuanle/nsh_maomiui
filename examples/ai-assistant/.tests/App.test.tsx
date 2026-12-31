import { open, test, expect } from "nsh/test";
test("dashboard validates the edited page after approval", async () => {
  const app = await open("../App.tsx", { platform: "windows", width: 1280, height: 840 });
  await app.press("id:edit");
  await app.waitFor("id:chat-approve");
  await app.press("id:chat-approve");
  await app.waitFor("错误率趋势");
  await app.waitFor("id:chat-branch");
  expect(app.shows("草稿 v2")).toBe(true);
});
test("a rejected mobile edit preserves the draft", async () => {
  const app = await open("../App.tsx", { platform: "windows", width: 390, height: 760 });
  await app.press("id:edit");
  await app.waitFor("id:chat-deny");
  await app.press("id:chat-deny");
  await app.waitFor("已拒绝");
  expect(app.shows("草稿 v1")).toBe(true);
});
test("Stop cancels approval without changing the dashboard", async () => {
  const app = await open("../App.tsx", { platform: "windows", width: 1140, height: 820 });
  await app.press("id:edit");
  await app.waitFor("id:chat-approve");
  await app.press("id:chat-send");
  await app.waitFor("已停止");
  expect(app.shows("id:chat-approve")).toBe(false);
  expect(app.shows("错误率趋势")).toBe(false);
});
test("undo uses the same page tool path and verifies the next revision", async () => {
  const app = await open("../App.tsx", { platform: "windows", width: 1240, height: 850 });
  await app.press("id:edit");
  await app.waitFor("id:chat-approve");
  await app.press("id:chat-approve");
  await app.waitFor("id:chat-branch");
  await app.waitUntil(() => app.shows("草稿 v2") && app.shows("撤销"));
  expect(app.shows("id:chat-retry")).toBe(false);
  await app.press("id:edit");
  await app.waitFor("id:chat-approve");
  await app.press("id:chat-approve");
  await app.waitFor("草稿 v3");
  expect(app.shows("错误率趋势")).toBe(false);
});
test("thinking gives way to a folded trace and exposes only a public command", async () => {
  const app = await open("../App.tsx", { platform: "windows", width: 390, height: 790 });
  await app.press("id:validate");
  await app.waitFor("正在思考");
  await app.waitFor("id:chat-retry");
  expect(app.shows("正在思考")).toBe(false);
  expect(app.shows("> fe_validate_design()")).toBe(false);
  await app.press("id:chat-process");
  await app.waitFor("> fe_validate_design()");
  await app.press("id:chat-process");
  await app.waitUntil(() => !app.shows("> fe_validate_design()"));
  await app.press("id:chat-copy-answer");
  await app.waitUntil(() => app.shows("已复制") || app.shows("已请求复制") || app.shows("复制失败"));
});
test("retry creates an independent version and preserves source drafts", async () => {
  const app = await open("../App.tsx", { platform: "windows", width: 390, height: 800 });
  await app.press("id:validate");
  await app.waitFor("id:chat-retry");
  await app.type("id:chat-input", "draft");
  await app.press("id:chat-retry");
  await app.waitFor("2 / 2");
  await app.waitFor("正在思考");
  await app.waitFor("id:chat-branch");
  expect(app.value("id:chat-input")).toBe("");
  await app.press("id:chat-prev");
  await app.waitFor("1 / 2");
  await app.waitUntil(() => app.value("id:chat-input") === "draft");
  await app.press("id:chat-branch");
  await app.waitFor("3 / 3");
  await app.waitFor("id:chat-branch");
  expect(app.value("id:chat-input")).toBe("");
});
test("editing the last prompt preserves the answer and allows cancelling", async () => {
  const app = await open("../App.tsx", { platform: "windows", width: 390, height: 800 });
  await app.press("id:validate");
  await app.waitFor("id:chat-edit");
  await app.press("id:chat-edit");
  await app.waitFor("编辑最后一条提问");
  expect(app.value("id:chat-input")).toBe("检查数据");
  await app.press("id:chat-cancel-edit");
  await app.waitUntil(() => app.value("id:chat-input") === "");
  await app.press("id:chat-edit");
  await app.type("id:chat-input", "123");
  const changed = app.value("id:chat-input")!;
  await app.press("id:chat-send");
  await app.waitFor("2 / 2");
  await app.waitFor(changed);
  await app.waitFor("id:chat-branch");
  await app.press("id:chat-prev");
  await app.waitFor("1 / 2");
  await app.waitUntil(() => !app.shows(changed));
});
test("fourth prompt compresses previous context while keeping the transcript", async () => {
  const app = await open("../App.tsx", { platform: "windows", width: 390, height: 810, reducedMotion: true });
  for (let i = 0; i < 3; i++) {
    await app.press("id:validate");
    await app.waitFor("正在思考");
    await app.waitFor("发送");
  }
  await app.press("id:validate");
  await app.waitFor("正在压缩上下文");
  await app.waitFor("上下文已压缩 · 原消息保留");
  await app.waitFor("发送");
  expect(app.shows("id:chat-retry")).toBe(true);
});
test("slash skills, mention and recent file reach the current BI request", async () => {
  const app = await open("../App.tsx", { platform: "windows", width: 390, height: 790, colorScheme: "dark" });
  await app.press("id:chat-add");
  await app.press("id:chat-candidate-file");
  await app.type("id:chat-input", "/");
  await app.waitFor("id:chat-option-diagnose");
  await app.press("id:chat-option-diagnose");
  await app.type("id:chat-input", "@");
  await app.press("id:chat-option-errors");
  expect(app.value("id:chat-input")).toBe("$diagnose @errors ");
  await app.press("id:chat-send");
  await app.waitFor("id:chat-retry");
  await app.waitFor("附件 · 请求样本.csv");
  await app.press("id:chat-edit");
  await app.waitFor("id:chat-file-remove");
  await app.press("id:chat-file-remove");
  expect(app.shows("id:chat-file-remove")).toBe(false);
});
test("image preview is resized independently and removal cancels upload", async () => {
  const app = await open("./Composer.fixture.tsx", { platform: "windows", width: 390, height: 640 });
  // Headless cannot rasterize an offscreen canvas. Exercise the actual Picker bridge with a vector file.
  let headless = false;
  try {
    await app.failImages("data:image/x-unused*");
    headless = true;
  } catch (error) {
    if (!(error instanceof Error && error.message.includes("headless only"))) throw error;
  }
  if (headless) {
    const picker = await open("../App.tsx", { platform: "windows", width: 390, height: 640 });
    picker.onPick(() => [
      {
        name: "preview.svg",
        type: "image/svg+xml",
        data: new TextEncoder().encode(
          '<svg xmlns="http://www.w3.org/2000/svg" width="32" height="24"><rect width="32" height="24" fill="blue"/></svg>'
        ),
      },
    ]);
    await picker.press("id:chat-add");
    await picker.press("id:chat-pick-image");
    await picker.waitFor("id:chat-thumbnail");
    await picker.press("id:chat-file-remove");
    expect(picker.shows("id:chat-thumbnail")).toBe(false);
    return;
  }
  await app.press("id:chat-add");
  await app.press("id:chat-pick-image");
  await app.waitFor("128x80");
  await app.waitFor("id:chat-thumbnail");
  await app.press("id:chat-file-remove");
  await app.waitFor("aborted");
  expect(app.shows("id:chat-thumbnail")).toBe(false);
});
test("upload retry enables sending without text", async () => {
  const app = await open("./Composer.fixture.tsx", { platform: "windows", width: 390, height: 640 });
  await app.press("id:chat-add");
  await app.press("id:chat-pick-file");
  await app.waitFor("id:chat-upload-retry");
  await app.press("id:chat-upload-retry");
  await app.waitFor("已就绪 · 1 KB");
  await app.press("id:chat-send");
  await app.waitFor("remote-report.csv");
});
test("async mention results cannot overwrite a newer query or match an email", async () => {
  const app = await open("./Composer.fixture.tsx", { platform: "windows", width: 390, height: 640 });
  await app.type("id:chat-input", "user@example.com https://host/path");
  expect(app.shows("id:chat-dismiss")).toBe(false);
  await app.type("id:chat-input", " @a");
  await app.type("id:chat-input", "b");
  await app.waitFor("id:chat-option-ab");
  await app.wait(420);
  expect(app.shows("id:chat-option-a")).toBe(false);
  await app.press("id:chat-option-ab");
  await app.waitFor("selected ab");
  await app.press("id:chat-send");
  await app.waitFor("ab");
});
test("keyboard navigates commands without sending a partial prompt", async () => {
  const app = await open("../App.tsx", { platform: "windows", width: 390, height: 790 });
  await app.type("id:chat-input", "/");
  await app.waitFor("id:chat-option-validate");
  await app.keyboard.press("down");
  await app.submit("id:chat-input");
  await app.waitUntil(() => app.value("id:chat-input") === "/trend ");
  expect(app.shows("id:chat-approve")).toBe(false);
  await app.type("id:chat-input", "$");
  await app.waitFor("id:chat-option-diagnose");
  await app.keyboard.press("escape");
  await app.waitUntil(() => !app.shows("id:chat-dismiss"));
});
test("offline seven-day chart approval works across compact navigation", async () => {
  const app = await open("../App.tsx", { width: 420, height: 820, reducedMotion: true });
  await app.type("id:chat-input", "添加七天错误率趋势图");
  await app.press("id:chat-send");
  await app.waitFor("id:chat-approve");
  expect(app.texts().join("").includes("范围为最近七天")).toBe(true);
  await app.press("id:chat-approve");
  await app.waitFor("草稿 v2");
  await app.waitFor("发送");
  await app.type("id:chat-input", "未发送的草稿");
  await app.press("id:chat-dashboard");
  await app.waitFor("最近七天错误率趋势");
  await app.press("id:chat-dashboard");
  await app.waitUntil(() => app.value("id:chat-input") === "未发送的草稿");
});
