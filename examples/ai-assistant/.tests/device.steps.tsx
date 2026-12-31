// Opt-in only. The launcher copies these steps beside the generated native entry.
import { test, expect, open } from "nsh/test";

test("on-device dialogue, approved chart and verified rollback", async () => {
  const app = await open("./App.tsx", { width: 1160, height: 820 });
  await app.type("id:chat-input", "offline draft");
  await app.press("id:chat-service");
  await app.waitFor("Apple 本机");
  expect(app.value("id:chat-input")).toBe("");
  const turn = async (button: string, tag: string, approval = false) => {
    const started = Date.now();
    await app.press("id:" + button);
    if (approval) {
      await app.waitFor("id:chat-approve", { timeout: 45000 });
      if (tag === "chart") {
        expect(app.shows("草稿 v1")).toBe(true);
        await app.screenshot("approval.png");
      }
      await app.press("id:chat-approve");
    }
    await app.waitFor("发送", { timeout: 100000 });
    await app.waitFor("id:chat-timing");
    console.log("TRIAL " + tag + " " + (Date.now() - started) + " ms", app.texts("id:chat-timing"), app.texts().slice(-12));
    await app.screenshot(tag + ".png");
  };
  await turn("validate", "today");
  expect(app.texts().join("").includes("2.70%")).toBe(true);
  await turn("week", "week");
  expect(app.texts().join("").includes("1.61%")).toBe(true);
  await turn("edit", "chart", true);
  await app.waitFor("最近七天错误率趋势");
  expect(app.shows("草稿 v2")).toBe(true);
  await turn("edit", "undo", true);
  expect(app.shows("最近七天错误率趋势")).toBe(false);
  expect(app.shows("草稿 v3")).toBe(true);
  await app.press("id:edit");
  await app.waitFor("id:chat-deny", { timeout: 45000 });
  await app.press("id:chat-deny");
  await app.waitFor("已拒绝");
  expect(app.shows("草稿 v3")).toBe(true);
  await app.press("id:validate");
  await app.press("id:chat-send");
  await app.waitFor("已停止");
  expect(app.shows("草稿 v3")).toBe(true);
  await app.press("id:chat-service");
  await app.waitUntil(() => app.value("id:chat-input") === "offline draft");
}, 420000);
