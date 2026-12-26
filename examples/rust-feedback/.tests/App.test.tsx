import { expect, open, test } from "nsh/test";

test("Rust posts to the originating UI and returns the row count", async () => {
  const app = await open("../App.tsx", { platform: "windows", width: 1100, height: 680 });
  await app.press("生成 CSV");
  await app.waitFor("正在生成 CSV…");
  await app.waitFor("Rust 正在处理 3 条记录");
  await app.waitFor("CSV 已生成");
  await app.waitFor("导出完成");
  await app.waitFor("本次生成 3 条记录");
  expect(app.shows("正在生成 CSV…")).toBe(false);
  await app.press("导出空列表");
  await app.waitFor("没有可导出的记录");
  await app.waitFor("本次生成 0 条记录");
  expect(app.shows("导出完成")).toBe(false);
});
