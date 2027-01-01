import { expect, open, test, type App } from "nsh/test";
import { getFileKind } from "../src/framework";

const start = () => open("./file-upload.fixture.tsx", { width: 380, height: 720 });
const sample = (name: string, value = "abcd") => ({ name, data: new TextEncoder().encode(value) });

// Real hosts show a system dialog instead of answering app.onPick.
async function canPick(app: App) {
  try {
    // onPick itself can be registered even when the host ignores it.
    await app.failImages("data:image/x-unused*");
    app.onPick(() => null);
    return true;
  } catch (error) {
    if (error instanceof Error && error.message.includes("headless only")) return false;
    throw error;
  }
}

test("FileUpload translates an existing rejection without reopening the picker", async () => {
  const app = await open("./component-i18n.fixture.tsx", { width: 640, height: 800 });
  if (!await canPick(app)) return;
  app.onPick(() => [sample("bad.pdf")]);
  await app.press("id:pick");
  await app.waitFor("bad.pdf 的文件类型不支持");
  await app.press("Switch");
  expect(app.shows("Unsupported file type for bad.pdf")).toBe(true);
  expect(app.picks().length).toBe(1);
});

test("FileUpload filters a mixed selection, appends up to the cap and removes one item", async () => {
  const app = await start();
  if (!await canPick(app)) return;
  await app.press("id:pick");
  expect(app.shows("changes 0")).toBe(true);
  app.onPick(() => [sample("one.TXT"), sample("bad.exe"), sample("large.md", "12345")]);
  await app.press("id:pick");
  await app.waitFor("one.TXT");
  expect(app.picks()[1].filters[0].extensions).toEqual(["txt", "md"]);
  expect(app.picks()[1].maxSize).toBe(4);
  expect(app.picks()[1].multiple).toBe(true);
  expect(app.texts().join(" ")).toContain("bad.exe 的文件类型不支持");
  expect(app.texts().join(" ")).toContain("large.md 超过大小限制");
  app.onPick(() => [sample("two.md"), sample("three.txt")]);
  await app.press("id:pick");
  expect(app.picks()[2].limit).toBe(2);
  await app.waitFor("three.txt");
  expect(app.accessibility("id:pick")?.disabled).toBe(true);
  expect(app.picks().length).toBe(3);
  await app.press("role:button[移除 two.md]");
  expect(app.shows("two.md")).toBe(false);
  expect(app.shows("one.TXT")).toBe(true);
  expect(app.shows("changes 3")).toBe(true);
  expect(app.accessibility("id:disabled")?.disabled).toBe(true);
  expect(app.picks().length).toBe(3);
});

test("FileUpload preserves single selection on rejection and cancellation, then replaces it", async () => {
  const app = await start();
  if (!await canPick(app)) return;
  app.onPick(() => [sample("invalid.pdf")]);
  await app.press("id:single");
  await app.waitFor("invalid.pdf 的文件类型不支持");
  expect(app.shows("old.txt")).toBe(true);
  app.onPick(() => [sample("new.txt")]);
  await app.press("id:single");
  await app.waitFor("new.txt");
  expect(app.shows("old.txt")).toBe(false);
  app.onPick(() => null);
  await app.press("id:single");
  expect(app.shows("new.txt")).toBe(true);
  expect(app.picks()[0].multiple).toBe(false);
});

test("FileUpload sends File bytes only on submit, allows retry and respects controlled veto", async () => {
  const app = await start();
  await app.waitFor("只读附件");
  await app.press("role:button[移除 fixed.txt]");
  expect(app.shows("fixed.txt")).toBe(true);
  expect(app.shows("errors 0")).toBe(true);
  await app.press("role:button[开始上传]");
  await app.waitFor("上传失败，请重试。");
  expect(app.shows("errors 1")).toBe(true);
  await app.press("role:button[重试上传]");
  await app.waitFor("old.txt / old");
  await app.waitFor("上传成功");
  await app.press("role:button[移除 old.txt]");
  expect(app.shows("上传成功")).toBe(false);
});

const advanced = () => open("./file-upload-advanced.fixture.tsx", { platform: "windows", width: 520, height: 780 });

test("FileUpload workbench search, picture modes and local multipart form share the selection", async () => {
  const app = await open("../App.tsx", { platform: "windows", width: 1280, height: 900 });
  await app.press("id:nav-showcase");
  await app.type("id:playground-search", "上传");
  await app.press("id:playground-match-FileUpload");
  await app.waitFor("id:file-example");
  await app.waitFor("id:file-retry");
  if (!await canPick(app)) return;
  const name = "contract_2026-12-31_22-21-46.pdf";
  app.onPick(() => [sample(name)]);
  await app.press("id:file-example");
  await app.waitFor(name);
  await app.waitFor("role:image[PDF 文档]");
  const cardContentWidth = 132 - 2 * 8;
  for (const mode of ["照片墙", "圆形照片"]) {
    await app.press("role:button[" + mode + "]");
    await app.waitFor("role:image[PDF 文档]");
    expect(app.layout("text:" + name)!.width).toBeLessThanOrEqual(cardContentWidth);
  }
  // The label and its tooltip both retain the full name.
  await app.hover("text:" + name);
  await app.waitUntil(() => app.count("text:" + name) === 2);
  await app.press("role:button[生成上传表单]");
  await app.waitFor("已加入表单 1");
  await app.press("role:button[移除 " + name + "]");
  await app.waitFor("已选择 0 / 3");
});

test("FileUpload classifies MIME-only files, compound names, generic MIME and unfamiliar files", () => {
  for (const [name, type, expected] of [
    ["contract", "application/pdf", "pdf"],
    ["draft.DocX", "application/zip", "word"],
    ["sales.XLSX", "application/octet-stream", "spreadsheet"],
    ["data", "text/csv; charset=utf-8", "spreadsheet"],
    ["slides", "application/vnd.openxmlformats-officedocument.presentationml.presentation", "presentation"],
    ["notes.md", "text/plain", "text"],
    ["bundle.TAR.GZ", "", "archive"],
    ["clip", "video/mp4", "video"],
    ["podcast", "Audio/MPEG", "audio"],
    ["font.woff2", "", "font"],
    ["data.tsx", "text/plain", "code"],
    ["portrait.JpEg", "", "image"],
    ["missing-extension", "image/webp", "image"],
    ["scan.png", "application/pdf", "pdf"],
    ["no-extension", "application/octet-stream", "file"],
    ["build.unknown", "", "file"],
  ]) expect(getFileKind({ name, type })).toBe(expected);
});

test("FileUpload shows icons, image thumbnails, custom fallback and optional plain rows", async () => {
  const app = await open("./file-visual.fixture.tsx", { platform: "windows", width: 420, height: 680 });
  await app.waitFor("role:image[电子表格]");
  await app.waitFor("role:image[poster.svg]");
  await app.waitFor("project icon");
  await app.press("id:icons");
  await app.waitFor("role:image[图片]");
  expect(app.shows("role:image[poster.svg]")).toBe(false);
  await app.press("id:plain");
  expect(app.shows("role:image[图片]")).toBe(false);
  expect(app.shows("role:image[电子表格]")).toBe(false);
  expect(app.shows("project icon")).toBe(false);
  expect(app.shows("table.csv")).toBe(true);
  await app.press("id:auto");
  await app.waitFor("role:image[poster.svg]");
  await app.press("role:button[移除 poster.svg]");
  expect(app.shows("role:image[poster.svg]")).toBe(false);
});

test("FileUpload transforms and revalidates each file before auto submit, respects veto and avoids resending", async () => {
  const app = await advanced();
  if (!await canPick(app)) return;
  app.onPick(() => [sample("skip.txt"), sample("invalid.txt"), sample("first.txt", " a ")]);
  await app.press("id:auto");
  await app.waitFor("log|1:a");
  expect(app.texts().join(" ")).toContain("未添加 skip.txt");
  expect(app.texts().join(" ")).toContain("bad.exe 的文件类型不支持");
  app.onPick(() => [sample("veto.txt")]);
  await app.press("id:auto");
  expect(app.shows("veto.txt")).toBe(false);
  app.onPick(() => [sample("second.txt", "b")]);
  await app.press("id:auto");
  await app.waitFor("log|1:a|1:b");
});

test("FileUpload native drop and paste share the list, preview and guarded removal", async () => {
  const app = await advanced();
  if (!await canPick(app)) return;
  await app.dropFiles("id:images-drop", ["file:///tmp/keep.txt"]);
  await app.waitFor("keep.txt");
  await app.paste("id:images-paste", { uris: ["file:///tmp/note.txt"] });
  await app.waitFor("note.txt");
  await app.press("role:button[预览 note.txt]");
  await app.waitFor("preview note.txt");
  await app.press("role:button[移除 keep.txt]");
  expect(app.shows("keep.txt")).toBe(true);
  await app.press("role:button[移除 note.txt]");
  expect(app.shows("note.txt")).toBe(false);
});

test("FileUpload cancellation signals the request and ignores late failure after retry", async () => {
  const app = await advanced();
  await app.press("role:button[开始上传]");
  await app.waitFor("role:button[取消上传]");
  expect(app.texts().join(" ")).toContain("45%");
  await app.press("role:button[取消上传]");
  await app.waitFor("已取消上传");
  await app.press("role:button[重试上传]");
  await app.waitFor("上传成功");
  await app.press("role:button[finish]");
  await app.waitFor("aborted");
  expect(app.shows("上传成功")).toBe(true);
  expect(app.shows("上传失败，请重试。")).toBe(false);
});
