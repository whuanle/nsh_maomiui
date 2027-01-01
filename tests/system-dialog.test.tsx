import { expect, open, test } from "nsh/test";
import { createPlatformServices } from "../src/framework/platform";

const error = { title: "启动失败", description: "数据目录不可用", confirmLabel: "知道了" };

test("system error waits for explicit acknowledgment without an overlay provider", async () => {
  let answer!: (result: { action: string }) => void;
  let resumed = false;
  const services = createPlatformServices({
    systemDialog: {
      show(options) {
        expect(options).toMatchObject({
          title: error.title, description: error.description, presentation: "alert",
          closeOnEscape: false, closeOnBackdropPress: false,
          actions: [{ id: "confirm", role: "default", label: "知道了" }],
        });
        return new Promise(resolve => { answer = resolve; });
      },
    },
  });
  const operation = services.systemDialog.error(error).then(result => { resumed = result.ok; });
  await new Promise(resolve => setTimeout(resolve, 0));
  expect(resumed).toBe(false);
  answer({ action: "confirm" });
  await operation;
  expect(resumed).toBe(true);
});

test("only a positive result allows retry, including after dismissal or host failure", async () => {
  const options = { ...error, confirmLabel: "重试", cancelLabel: "停止" };
  const answers = [null, "cancel", "unknown", "confirm"];
  const { systemDialog } = createPlatformServices({
    systemDialog: {
      async show() {
        if (!answers.length) throw { code: "ERR_FEATURE_UNAVAILABLE" };
        return { action: answers.shift() };
      },
    },
  });
  expect(await systemDialog.error(error)).toEqual({ ok: false, reason: "cancelled" });
  expect(await systemDialog.confirm(options)).toEqual({ ok: false, reason: "cancelled" });
  expect(await systemDialog.confirm(options)).toEqual({ ok: false, reason: "cancelled" });
  expect((await systemDialog.confirm(options)).ok).toBe(true);
  expect(await systemDialog.error(error)).toMatchObject({ ok: false, reason: "unavailable" });
});

const entry = "../cases/overlay-window-case.tsx";
const desktop = { platform: "windows", width: 1200, height: 800 } as const;

test("workbench system error has one button and cannot be dismissed by the backdrop", async () => {
  const app = await open("../App.tsx", desktop);
  await app.press("id:nav-showcase");
  await app.press("id:playground-group");
  await app.type("id:gallery-filter", "浮层与窗口");
  await app.press("role:option[浮层与窗口]");
  app.onDialog(() => "确认");
  await app.press("id:overlay-system-error");
  await app.waitFor("SystemDialog · 已确认错误，同步已停止");
  expect(app.dialogs()).toEqual([{
    title: "无法启动同步", message: "找不到数据目录。请检查目录设置后重新启动同步。",
    buttons: ["确认"], cancelable: false, sheet: false,
  }]);
});

test("host destructive confirmation distinguishes cancel and discard", async () => {
  const app = await open(entry, desktop);
  app.onDialog(() => "继续编辑");
  await app.press("id:overlay-system-alert");
  await app.waitFor("SystemDialog · 继续编辑");
  app.onDialog(() => "放弃");
  await app.press("id:overlay-system-alert");
  await app.waitFor("SystemDialog · 已放弃草稿");
});
