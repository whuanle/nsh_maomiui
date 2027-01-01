import { expect, open, test } from "nsh/test";

const setup = () => open("./editor-toolbar.fixture.tsx", { width: 750, height: 500 });

test("editor commands share dynamic labels, disabled state and execution across custom controls and shortcuts", async () => {
  const app = await setup();
  await app.waitFor("Start");
  await app.waitFor("End");
  await app.waitFor("Insert A");
  await app.press("id:custom");
  expect(app.value("id:source")).toBe("A");
  await app.press("id:rename");
  await app.waitFor("Insert B");
  await app.press("id:alternate");
  expect(app.value("id:source")).toBe("AB");
  await app.keyboard.press("mod+shift+j");
  expect(app.value("id:source")).toBe("ABB");
  await app.press("id:lock");
  for (const id of ["custom", "alternate", "toolbar-undo", "rich-bold", "rich-inspect"]) {
    expect(app.enabled("id:" + id)).toBe(false);
  }
  await app.keyboard.press("mod+shift+j");
  expect(app.value("id:source")).toBe("ABB");
  await app.press("id:lock");
  await app.press("id:toolbar-undo");
  expect(app.value("id:source") === "ABB").toBe(false);
});

test("async editor commands block repeat presses and surface errors, then allow a retry", async () => {
  const app = await setup();
  await app.press("id:toolbar-request");
  await app.waitFor("In progress");
  expect(app.enabled("id:toolbar-request")).toBe(false);
  await app.press("id:reject");
  await app.waitFor("Failed request");
  expect(app.enabled("id:toolbar-request")).toBe(true);
});

test("the default toolbar and custom commands follow rich selection, history and editability", async () => {
  const app = await setup();
  await app.waitFor("Strong");
  expect(app.enabled("id:rich-undo")).toBe(false);
  expect(app.enabled("id:rich-table")).toBe(false); // This session has no TableKit.
  await app.type("id:note", "Plan");
  await app.keyboard.press("mod+a");
  await app.press("id:rich-bold");
  expect(app.spanStyle("id:note >> text:Plan").fontWeight).toBe(700);
  expect(app.accessibility("id:rich-inspect")?.selected).toBe(true);
  await app.press("id:rich-inspect");
  await app.waitFor("**Plan**");
  await app.press("id:rich-undo");
  expect(app.enabled("id:rich-redo")).toBe(true);
  expect(app.accessibility("id:rich-inspect")?.selected).toBe(false);
  await app.keyboard.press("mod+a");
  await app.keyboard.press("backspace");
  expect(app.enabled("id:rich-inspect")).toBe(false);
});
