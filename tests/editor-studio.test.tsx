import { open, expect, test } from "nsh/test";
import { createEditorDocument, type EditorFiles } from "maomi-ui-editor";
import { createNoteSession } from "maomi-ui-editor/rich";

const encode = (text: string) => new TextEncoder().encode(text);
const setup = () => open("./editor-studio.fixture.tsx", { width: 980, height: 660 });

// NSH 0.11.1 cannot inject marked text in a browser. Limit the exception
// to starting that operation, so no document or history assertion can be lost.
async function startComposition(app: Awaited<ReturnType<typeof setup>>, id: string, text: string) {
  try {
    await app.compose(id, text);
    return true;
  } catch (error) {
    if (error instanceof Error && error.message.startsWith("`compose` runs headless")) return false;
    throw error;
  }
}

test("Studio preserves BOM and CRLF, detects external changes and tracks edits that arrive mid-save", async () => {
  let bytes = encode("\ufeff第一行\r\n");
  const doc = createEditorDocument({ path: "a.ts", bytes });
  const files: EditorFiles = { async read() { return bytes; }, async write(_, next) { bytes = next; } };
  expect(doc.text()).toBe("第一行\n");
  doc.text.set("第二行\n");
  const pending = doc.save(files, "a.ts");
  doc.text.set("另一个版本");
  expect(await pending).toBe(false);
  expect(doc.before()).toBe("第二行\n");
  expect(doc.dirty()).toBe(true);
  expect(Array.from(bytes)).toEqual(Array.from(encode("\ufeff第二行\r\n")));
  bytes = encode("changed");
  let failed = false;
  try { await doc.save(files, "a.ts"); } catch { failed = true; }
  expect(failed).toBe(true);
  expect(new TextDecoder().decode(bytes)).toBe("changed");
  expect(doc.text()).toBe("另一个版本");
});

test("Studio rejects binary, invalid UTF-8 and unsafe or unsupported notes", () => {
  for (const bytes of [new Uint8Array([0]), new Uint8Array([255]), encode("a\nb\r\n")]) {
    expect(() => createEditorDocument({ path: "a", bytes })).toThrow();
  }
  for (const source of ["{}", '{"version":2,"doc":{"type":"doc"}}',
    '{"version":1,"doc":{"type":"doc","content":[{"type":"image","attrs":{"src":"file:///tmp/example"}}]}}']) {
    expect(() => createNoteSession(source)).toThrow();
  }
});

test("Studio search and review preserve source, undo and a verified save", async () => {
  const app = await setup();
  await app.type("id:studio-code", "let title = '旧稿';");
  await app.keyboard.press("mod+f");
  await app.type("id:studio-query", "旧稿");
  await app.type("id:studio-replacement", "新稿");
  await app.press("id:studio-replace-all");
  await app.press("id:studio-diff");
  await app.waitFor("id:studio-review");
  await app.press("id:studio-edit");
  expect(app.value("id:studio-code")).toBe("let title = '新稿';");
  await app.press("id:studio-undo");
  expect(app.value("id:studio-code")).toBe("let title = '旧稿';");
  await app.press("id:studio-redo");
  await app.keyboard.press("mod+s");
  await app.waitFor("已保存并核对");
  await app.press("id:studio-close");
  await app.press("id:studio-open");
  expect(app.value("id:studio-code")).toBe("let title = '新稿';");
});

test("Studio cancel and failed save keep the draft, discard resets the native undo stack", async () => {
  const app = await setup();
  await app.type("id:studio-code", "deny");
  app.onDialog(() => "取消");
  await app.press("id:studio-close");
  expect(app.value("id:studio-code")).toBe("deny");
  app.onDialog(() => "保存");
  await app.press("id:studio-new");
  expect(app.texts("id:studio-message").join("").includes("EACCES")).toBe(true);
  expect(app.value("id:studio-code")).toBe("deny");
  app.onDialog(() => "放弃");
  await app.press("id:studio-new");
  await app.press("id:studio-undo");
  expect(app.value("id:studio-code")).toBe("");
});

test("Studio reopens a note with heading and bold, and previews Markdown without replacing source", async () => {
  const app = await setup();
  await app.press("id:studio-rich");
  await app.type("id:studio-note", "周报");
  await app.keyboard.press("mod+a");
  await app.press("id:studio-bold");
  await app.press("id:studio-heading");
  app.onDialog(() => "保存");
  await app.press("id:studio-markdown");
  const text = "# 简报\n\n**正文**";
  await app.paste("id:studio-code", { text });
  await app.press("id:studio-read");
  await app.waitFor("id:studio-preview");
  await app.press("id:studio-edit");
  expect(app.value("id:studio-code")).toBe(text);
  app.onDialog(() => "放弃");
  await app.press("id:studio-open");
  await app.waitFor("周报");
  expect(app.spanStyle("id:studio-note >> text:周报").fontWeight).toBe(700);
});

test("Studio list and link commands follow the selection and retain it during URL input", async () => {
  const app = await setup();
  await app.press("id:studio-rich");
  await app.type("id:studio-note", "Maomi");
  await app.keyboard.press("mod+a");
  await app.press("id:studio-link");
  await app.type("id:studio-url", "https://example.com/");
  await app.press("id:studio-apply");
  await app.press("id:studio-list");
  await app.press("id:studio-save");
  await app.press("id:studio-close");
  await app.press("id:studio-open");
  await app.waitFor("Maomi");
  expect(app.accessibility("id:studio-list")?.pressed).toBe("true");
  expect(app.spanStyle("id:studio-note >> text:Maomi").underline).toBe(true);
});

test("Studio Chinese composition, paste, selection indentation and keyboard history keep exact source", async () => {
  const app = await setup();
  const text = "const city = '广州';\nconst month = 2;";
  await app.type("id:studio-code", "const city = '");
  const initial = app.value("id:studio-code");
  if (await startComposition(app, "id:studio-code", "guangzhou")) {
    expect(app.value("id:studio-code")).toBe(initial);
    await app.compose("id:studio-code", "");
  } else {
    await app.type("id:studio-code", "广州");
    expect(app.value("id:studio-code")?.includes("广州")).toBe(true);
  }
  await app.keyboard.press("mod+a");
  await app.paste("id:studio-code", { text });
  expect(app.value("id:studio-code")).toBe(text);
  await app.keyboard.press("mod+a");
  await app.keyboard.press("tab");
  const indented = text.replace(/^/gm, "  ");
  expect(app.value("id:studio-code")).toBe(indented);
  await app.keyboard.press("shift+tab");
  expect(app.value("id:studio-code")).toBe(text);
  await app.keyboard.press("mod+z");
  expect(app.value("id:studio-code")).toBe(indented);
  await app.keyboard.press("mod+shift+z");
  expect(app.value("id:studio-code")).toBe(text);
  await app.keyboard.press("mod+shift+s");
  await app.waitFor("已保存并核对");
  await app.press("id:studio-close");
  await app.keyboard.press("mod+o");
  expect(app.value("id:studio-code")).toBe(text);
});

test("Studio rich search handles Chinese, one-step undo and selection formatting across reopen", async () => {
  const app = await setup();
  await app.press("id:studio-rich");
  if (await startComposition(app, "id:studio-note", "zhongwen")) {
    expect(app.enabled("id:studio-save")).toBe(false);
    await app.compose("id:studio-note", "");
  }
  expect(app.enabled("id:studio-save")).toBe(true);
  await app.type("id:studio-note", "中文 测试 中文");
  await app.keyboard.press("mod+a");
  await app.keyboard.press("mod+b");
  expect(app.accessibility("id:studio-bold")?.pressed).toBe("true");
  await app.keyboard.press("mod+f");
  await app.type("id:studio-query", "中文");
  await app.type("id:studio-replacement", "拼音");
  expect(app.texts("id:studio-matches")).toEqual(["匹配 2"]);
  await app.press("id:studio-next");
  await app.press("id:studio-previous");
  await app.press("id:studio-replace-all");
  await app.waitFor("拼音 测试 拼音");
  expect(app.texts("id:studio-matches")).toEqual(["匹配 0"]);
  await app.press("id:studio-undo");
  await app.waitFor("中文 测试 中文");
  await app.press("id:studio-redo");
  await app.press("id:studio-save");
  await app.press("id:studio-close");
  await app.press("id:studio-open");
  await app.waitFor("拼音 测试 拼音");
  expect(app.spanStyle("id:studio-note >> text:拼音 测试 拼音").fontWeight).toBe(700);
});

test("Studio restores the Markdown scroll position for this document only", async () => {
  const app = await setup();
  const text = "# 预览\n\n" + "- 已读\n- 未读\n\n".repeat(40);
  await app.press("id:studio-markdown");
  await app.paste("id:studio-code", { text });
  await app.press("id:studio-read");
  const top = app.layout("id:studio-preview")!.y;
  await app.scroll("id:studio-scroll", 420);
  const y = app.layout("id:studio-preview")!.y;
  expect(y < top - 300).toBe(true);
  await app.press("id:studio-edit");
  expect(app.value("id:studio-code")).toBe(text);
  await app.press("id:studio-read");
  expect(app.layout("id:studio-preview")!.y).toBe(y);
  app.onDialog(() => "放弃");
  await app.press("id:studio-markdown");
  await app.paste("id:studio-code", { text });
  await app.press("id:studio-read");
  expect(app.layout("id:studio-preview")!.y).toBe(top);
});

test("Studio rejects invalid rich links and malformed embedded images on load", () => {
  const note = (node: object) => JSON.stringify({ version: 1, doc: { type: "doc", content: [{ type: "paragraph", content: [node] }] } });
  for (const href of ["https://", "javascript:void(0)", "https://a@b.example", "https://example.com/has spaces"]) {
    expect(() => createNoteSession(note({ type: "text", text: "URL", marks: [{ type: "link", attrs: { href } }] }))).toThrow();
  }
  for (const src of ["data:image/png;base64,a=", "data:image/png;base64," + "aaaa".repeat(700000)]) {
    expect(() => createNoteSession(note({ type: "image", attrs: { src } }))).toThrow();
  }
});

test("Studio table commands and repeated Find keep keyboard control in a narrow window", async () => {
  const app = await open("./editor-studio.fixture.tsx", { width: 500, height: 550 });
  await app.press("id:studio-rich");
  await app.press("id:studio-table");
  await app.type("id:studio-note", "数量");
  await app.press("id:studio-add-row");
  await app.press("id:studio-add-column");
  await app.press("id:studio-header");
  await app.keyboard.press("tab");
  await app.type("id:studio-note", "金额");
  await app.keyboard.press("mod+f");
  await app.type("id:studio-query", "数量");
  await app.press("id:studio-next");
  expect(app.layout("id:studio-replace-all")?.clipped).toBe(false);
  expect((app.layout("id:studio-note")?.height ?? 0) > 70).toBe(true);
  await app.keyboard.press("mod+f");
  await app.keyboard.press("mod+a");
  await app.keyboard.press("backspace");
  expect(app.value("id:studio-query")).toBe("");
  await app.press("id:studio-find");
  await app.waitFor("数量");
  await app.waitFor("金额");
});
