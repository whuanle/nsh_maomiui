import { expect, open, test } from "nsh/test";

test("docs open in the browser without a Gallery panel or changes to the draft", async () => {
  const app = await open("../Gallery.tsx", { width: 650, height: 720 });
  await app.type("id:playground-input", "draft");
  const before = app.layout("id:playground-input");
  await app.press("id:gallery-docs-Dialog");
  expect(app.openedUrls()).toEqual(["https://docs.whuanle.cn/zh/nsh__maomiui/Dialog"]);
  expect(app.count("id:gallery-reader")).toBe(0);
  expect(app.layout("id:playground-input")).toEqual(before);
  expect(app.value("id:playground-input")).toBe("draft");
  await app.press("id:gallery-code-Dialog");
  await app.waitFor("id:gallery-source");
  expect(app.value("id:gallery-source")?.includes("<Dialog ")).toBe(true);
  await app.press("id:gallery-github");
  expect(app.openedUrls()[1]).toBe("https://github.com/whuanle/nsh_maomiui/blob/main/src/workbench/pages/BasicsExample.tsx");
});

test("the link follows the selected language and the individual demo on a shared page", async () => {
  const app = await open("../Gallery.tsx", { width: 1200, height: 760 });
  await app.press("id:gallery-nav-input");
  await app.press("id:gallery-docs-OtpInput");
  await app.press("id:playground-locale");
  await app.press("English");
  await app.press("id:gallery-docs-Slider");
  expect(app.openedUrls()).toEqual([
    "https://docs.whuanle.cn/zh/nsh__maomiui/OtpInput",
    "https://docs.whuanle.cn/en/nsh__maomiui/Slider",
  ]);
  expect(app.count("id:gallery-reader")).toBe(0);
});

test("a browser failure shows feedback and leaves the example interactive", async () => {
  const app = await open("../Gallery.tsx", { width: 1200, height: 760 });
  await app.failOpenUrls("https://docs.whuanle.cn/*");
  await app.press("id:gallery-docs-Checkbox");
  await app.waitFor("无法打开浏览器");
  expect(app.count("id:gallery-reader")).toBe(0);
  await app.type("id:playground-input", "still editing");
  expect(app.value("id:playground-input")).toBe("still editing");
});
