import { expect, open, test } from "nsh/test";

const example = () => open("./field-variants.fixture.tsx", { platform: "windows", width: 1010, height: 800 });

test("field variants keep edits through layout changes, count code points and expose errors", async () => {
  const app = await example();
  expect(app.layout("id:name")?.height).toBe(40);
  expect(app.spanStyle("text:*").color).toBe("#991122ff");
  await app.press("Send");
  await app.waitFor("Missing");
  await app.type("id:name", "文😀");
  expect(app.spanStyle("text:2 / 7").color).toBe("#778899ff");
  await app.press("Send");
  await app.waitFor("Sent");
  expect(app.viewStyle("id:note")?.backgroundColor).toBe("#113355ff");
  expect(app.spanStyle("text:Invalid input").color).toBe("#aa1122ff");
  expect(app.accessibility("id:note")?.description).toBe("Invalid input");
  const x = app.layout("id:name")!.x;
  await app.press("Change");
  expect(app.layout("id:name")?.height).toBe(28);
  expect(app.layout("id:name")!.x).toBeGreaterThan(x);
  expect(app.value("id:name")).toBe("文😀");
  expect(app.enabled("Send")).toBe(false);
});

test("choice surfaces follow selection, disabled loading state and high contrast", async () => {
  const app = await example();
  expect(app.viewStyle("id:check")?.backgroundColor).toBe("#722ed1ff");
  expect(app.layout("id:check")?.height).toBe(40);
  await app.press("Notify");
  expect(app.accessibility("id:check")?.checked).toBe("false");
  expect(app.viewStyle("id:check")?.backgroundColor).toBe("#ffffffff");
  await app.press("Notify");
  await app.press("Office");
  expect(app.accessibility("role:radio[Office]")?.checked).toBe("true");
  await app.press("Sync");
  await app.press("Change");
  expect(app.viewStyle("id:check")?.backgroundColor).toBe("#ffff00ff");
  expect(app.accessibility("id:sync")?.disabled).toBe(true);
  expect(app.shows("加载中…")).toBe(true);
  await expect(app.press("id:sync")).rejects.toMatchObject({ code: "ERR_NSH_TEST_DISABLED" });
  await app.press("Change");
  expect(app.accessibility("id:sync")?.checked).toBe("true");
});

test("custom option fields, date formatting and calendar colors reach native parts", async () => {
  const app = await example();
  expect(app.layout("id:time")?.height).toBe(28);
  expect(app.spanStyle("text:11-18").color).toBe("#224466ff");
  expect(app.shows("label:2026-12-14")).toBe(true);
  expect(app.viewStyle("label:2026-11-19")?.backgroundColor).toBe("#722ed1ff");
  await app.press("label:2026-11-21");
  expect(app.viewStyle("label:2026-11-21")?.backgroundColor).toBe("#722ed1ff");
  expect(app.viewStyle("id:edit")?.backgroundColor).toBe("#aa99bbff");
  expect(app.shows("Units 3")).toBe(true);
  await app.press("＋");
  await app.waitFor("Units 4");
  await app.press("role:button[Clear fruit]");
  await app.waitFor("请选择");
  await app.press("id:select");
  await app.waitFor("id:find");
  await app.type("id:find", "zzzz");
  await app.waitFor("Not found");
  await app.keyboard.press("escape");
});

test("filter actions receive tailwind classes and report clear independently from reset", async () => {
  const app = await example();
  expect(app.spanStyle("text:Clear").fontWeight).toBe(700);
  expect(app.spanStyle("text:Reset").color).toBe("#314151ff");
  await app.press("Clear");
  await app.waitFor("Cleared");
  expect(app.value("id:search")).toBe("");
  await app.press("Reset");
  expect(app.value("id:search")).toBe("reset");
  await app.press("Archive");
  await app.waitFor("Archived");
});
