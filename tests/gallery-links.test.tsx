import { expect, open, test } from "nsh/test";

test("docs open in the browser without a Gallery panel or changes to the draft", async () => {
  const app = await open("../Gallery.tsx", { width: 650, height: 720 });
  await app.press("id:gallery-open-navigation");
  await app.type("id:playground-search", "TextArea");
  await app.press("id:playground-match-TextArea");
  await app.type("id:note", "draft");
  const before = app.layout("id:note");
  await app.press("id:gallery-docs-TextArea");
  expect(app.openedUrls()).toEqual(["https://docs.whuanle.cn/zh/nsh__maomiui/TextArea"]);
  expect(app.count("id:gallery-reader")).toBe(0);
  expect(app.layout("id:note")).toEqual(before);
  expect(app.value("id:note")).toBe("draft");
  await app.press("id:gallery-code-TextArea");
  await app.waitFor("id:gallery-source");
  expect(app.value("id:gallery-source")?.includes("<TextArea ")).toBe(true);
  await app.press("id:gallery-github");
  expect(app.openedUrls()[1]).toBe("https://github.com/whuanle/nsh_maomiui/blob/main/cases/gallery/TextArea.tsx");
});

test("the link follows the selected language and the active component page", async () => {
  const app = await open("../Gallery.tsx", { width: 1200, height: 760 });
  await app.press("id:gallery-category-fields");
  await app.press("id:gallery-nav-OtpInput");
  await app.press("id:gallery-docs-OtpInput");
  await app.press("id:playground-locale");
  await app.press("English");
  await app.press("id:gallery-nav-Slider");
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
  await app.press("id:gallery-category-fields");
  await app.press("id:gallery-nav-TextArea");
  await app.press("id:gallery-docs-TextArea");
  await app.waitFor("无法打开浏览器");
  expect(app.count("id:gallery-reader")).toBe(0);
  await app.type("id:note", "still editing");
  expect(app.value("id:note")).toBe("still editing");
});
