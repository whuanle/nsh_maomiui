import { open, expect, test } from "nsh/test";
import { createEditorDocument, type EditorFiles } from "maomi-ui-editor";
import { createNoteSession } from "maomi-ui-editor/rich";

const encode = (text: string) => new TextEncoder().encode(text);
const setup = () => open("./editor-studio.fixture.tsx", { width: 980, height: 660 });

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
