import { expect, open, test } from "nsh/test";

const desktop = { platform: "windows", width: 800, height: 520 } as const;

test("Rust reports the submitted snapshot while the next draft stays editable", async () => {
  const app = await open("../App.tsx", desktop);
  await app.press("生成 CSV");
  await app.waitFor("已处理 1 / 3");
  await app.clear("id:names");
  await app.type("id:names", 'A"B');
  await app.waitFor("本次 3 行，21 字节");
  await app.waitFor("累计成功 1 次");
  await app.press("生成 CSV");
  await app.waitFor("本次 1 行，8 字节");
  await app.waitFor("累计成功 2 次");
});

test("invalid input and cancellation allow retry without counting a batch", async () => {
  const app = await open("../App.tsx", desktop);
  await app.clear("id:names");
  await app.type("id:names", " ， ");
  await app.press("生成 CSV");
  await app.waitFor("请输入 1 到 20 个名字");
  await app.clear("id:names");
  await app.type("id:names", "甲，乙");
  await app.press("生成 CSV");
  await app.waitFor("已处理 1 / 2");
  await app.press("取消");
  await app.waitFor("已取消");
  expect(app.shows("累计成功 0 次")).toBe(true);
  await app.press("生成 CSV");
  await app.waitFor("本次 2 行，14 字节");
  await app.waitFor("累计成功 1 次");
});

test("unmount cancels the old job and preserves only Rust totals", async () => {
  const app = await open("../App.tsx", desktop);
  await app.press("生成 CSV");
  await app.waitFor("累计成功 1 次");
  await app.press("生成 CSV");
  await app.waitFor("已处理 1 / 3");
  await app.press("关闭面板");
  await app.press("打开面板");
  await app.wait(1000);
  expect(app.shows("等待生成")).toBe(true);
  expect(app.shows("累计成功 1 次")).toBe(true);
});
