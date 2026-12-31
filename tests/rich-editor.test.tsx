import { expect, open, test } from "nsh/test";

// Use the host modifier. Forcing Windows on AppKit maps Mod+A to Control+A (line start).
const note = () => open("../cases/rich-editor-case.tsx", { width: 780, height: 550 });

test("note preserves bold content across undo, redo and a JSON snapshot restore", async () => {
  const app = await note();
  expect(app.enabled("id:restore")).toBe(false);
  expect(app.enabled("id:undo")).toBe(false);
  await app.type("id:note", "Plan");
  await app.waitFor("text:Markdown · Plan");
  await app.keyboard.press("mod+a");
  await app.press("id:bold");
  await app.waitFor("text:Markdown · **Plan**");
  expect(app.spanStyle("id:note >> text:Plan").fontWeight).toBe(700);
  await app.press("id:undo");
  await app.waitFor("text:Markdown · Plan");
  expect(app.spanStyle("id:note >> text:Plan").fontWeight).toBe(400);
  await app.press("id:redo");
  await app.waitFor("text:Markdown · **Plan**");
  await app.press("id:snapshot");
  await app.waitFor("更新快照");
  await app.keyboard.press("mod+a");
  await app.keyboard.press("backspace");
  await app.waitFor("text:Markdown · 空白");
  await app.press("id:restore");
  await app.waitFor("text:Markdown · **Plan**");
  expect(app.spanStyle("id:note >> text:Plan").fontWeight).toBe(700);
});

test("read-only note blocks destructive keys and commands until editing resumes", async () => {
  const app = await note();
  await app.type("id:note", "Draft");
  await app.waitFor("text:Markdown · Draft");
  await app.press("id:snapshot");
  await app.press("id:lock");
  for (const button of ["bold", "undo", "redo", "snapshot", "restore"]) {
    expect(app.enabled("id:" + button)).toBe(false);
  }
  await app.keyboard.press("mod+a");
  await app.keyboard.press("backspace");
  expect(app.shows("text:Markdown · Draft")).toBe(true);
  await app.press("id:lock");
  await app.keyboard.press("mod+a");
  await app.keyboard.press("backspace");
  await app.waitFor("text:Markdown · 空白");
});
