import { open, test } from "nsh/test";
test("the agent runtime controls a native CSV job without chat UI", async () => {
  const app = await open("../AiTool.tsx");
  await app.press("执行");
  await app.waitFor("CSV 12 字节");
  await app.press("执行");
  await app.waitFor("running");
  await app.press("取消");
  await app.waitFor("cancelled");
});
