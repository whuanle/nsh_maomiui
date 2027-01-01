import { expect, open, test } from "nsh/test";

const start = () => open("./context-theme.fixture.tsx", { platform: "windows", width: 640, height: 720 });

test("component sheets cascade through routes, slots and states without replacing the field", async () => {
  const app = await start();
  const background = (id: string) => app.viewStyle("id:" + id)?.backgroundColor;
  expect(background("global")).toBe("#123456ff");
  expect(app.shows("Native light")).toBe(true);
  expect(background("secondary")).toBe("#123456ff");
  expect(background("local")).toBe("#007affff");
  expect(app.layout("id:local")?.height).toBe(42);
  expect(app.spanStyle("text:Local").fontWeight).toBe(700);
  expect(app.spanStyle("text:Local").color).toBe("#abcdffff");
  expect(background("explicit")).toBe("#cc1122ff");
  expect(app.spanStyle("text:Explicit").color).toBe("#ffffffff");
  expect(background("draft")).toBe("#ddeeffff");
  expect(app.layout("id:swatch")?.width).toBe(55);
  expect(background("extension")).toBe("#526678ff");
  await app.hover("id:local");
  expect(background("local")).toBe("#0060ddff");
  await app.hover("id:global");
  await app.type("id:draft", "draft");
  await app.press("Switch");
  expect(background("local")).toBe("#123456ff");
  expect(app.value("id:draft")).toBe("draft");
  await app.press("Switch");
  await app.press("Message");
  await app.waitFor("id:message-sample");
  expect(background("message-sample")).toBe("#654321ff");
  await app.press("Home");
  await app.waitFor("main/Alice/en/home");
  expect(app.shows("Native light")).toBe(true);
  expect(background("home")).toBe("#123456ff");
});

test("the workbench switches an imported stylesheet on the example subtree", async () => {
  const app = await open("../App.tsx", { platform: "windows", width: 1280, height: 800 });
  await app.press("id:nav-showcase");
  await app.press("id:playground-group");
  await app.type("id:gallery-filter", "环境与上下文");
  await app.press("role:option[环境与上下文]");
  await app.waitFor("id:theme-local");
  const background = () => app.viewStyle("id:theme-local")?.backgroundColor;
  expect(background()).toBe("#007affff");
  await app.press("id:theme-local");
  await app.hover("id:theme-inherited");
  expect(background()).not.toBe("#007affff");
  expect(app.value("id:theme-draft")).toBe("Maomi UI");
  await app.press("id:theme-inherited");
  expect(app.value("id:theme-draft")).toBe("");
});

test("a captured page shares live data and router while the receiving window owns its identity", async () => {
  const app = await start();
  await app.waitFor("main/Alice/en/details");
  await app.press("Local");
  await app.waitFor("child/Alice/en/details");
  expect(app.shows("child/other/en/details")).toBe(true);
  expect(app.viewStyle("id:child-button")?.backgroundColor).toBe("#007affff");
  await app.press("Rename");
  await app.waitFor("child/Bob/en/details");
  expect(app.shows("main/Bob/en/details")).toBe(true);
  await app.press("Local");
  await app.waitUntil(() => !app.shows("id:child-button"));
  expect(app.shows("main/Bob/en/details")).toBe(true);
});

test("imperative desktop windows keep page bindings after the opening callback returns", async () => {
  const app = await start();
  if (!app.shows("Detached")) return;
  await app.press("Detached");
  await app.waitFor("report/Alice/en/details");
  await app.press("Rename");
  await app.waitFor("report/Bob/en/details");
  await app.window("report").pressClose();
  await app.waitUntil(() => app.window("report").state() === null);
  expect(app.shows("main/Bob/en/details")).toBe(true);
});
