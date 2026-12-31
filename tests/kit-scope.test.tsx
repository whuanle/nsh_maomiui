import { expect, open, test } from "nsh/test";

const start = () => open("./kit-scope.fixture.tsx", { platform: "windows", width: 540, height: 760 });

test("live exclusion, replacement and isolation remove whole kits without remounting an uncontrolled field", async () => {
  const app = await start();
  expect(app.shows("local/72/fade")).toBe(true);
  expect(app.shows("replace/0/fade")).toBe(true);
  expect(app.shows("plain/-/-")).toBe(true);
  expect(app.shows("again/72/-")).toBe(true);
  expect(app.shows("id:ink-replace")).toBe(false);
  expect(app.viewStyle("id:explicit")?.backgroundColor).toBe("#defabcff");
  await app.type("id:draft", "保留 draft");
  for (const action of ["Filter", "Toggle", "Contrast"]) {
    await app.press(action);
    await app.waitFor("id:ink-local", { state: "gone" });
    expect(app.viewStyle("id:local")?.backgroundColor).not.toBe("#314159ff");
    if (action !== "Contrast") expect(app.shows("local/150/fade")).toBe(true);
    await app.press(action);
    await app.waitFor("id:ink-local");
    expect(app.viewStyle("id:local")?.backgroundColor).toBe("#314159ff");
    expect(app.value("id:draft")).toBe("保留 draft");
  }
});

test("an imperative dialog sees source kit changes and removes its template on exclusion", async () => {
  const app = await start();
  await app.press("Confirm");
  await app.waitFor("id:scope-modal-glass");
  await app.keyboard.press("escape");
  await app.waitFor("id:scope-modal", { state: "gone" });
  await app.press("Filter");
  await app.press("Confirm");
  await app.waitFor("id:scope-modal");
  expect(app.shows("id:scope-modal-glass")).toBe(false);
});

test("a destination isolates kits by default and a per-open override can inherit beyond its source", async () => {
  const app = await start();
  await app.press("Open");
  await app.waitFor("assistant/150/fade");
  expect(app.shows("id:ink-assistant")).toBe(false);
  const desktop = app.windowIds().includes("assistant");
  if (desktop) await app.window("assistant").pressClose();
  else await app.keyboard.press("escape");
  await app.waitFor("id:assistant", { state: "gone" });
  await app.press("Inherit");
  await app.waitFor("assistant/72/fade");
  await app.press(desktop ? "Leave" : "id:destination-leave");
  expect(app.shows("Inherit")).toBe(false);
  expect(app.shows("id:ink-assistant")).toBe(true);
  await app.press(desktop ? "Toggle" : "id:destination-toggle");
  await app.waitFor("assistant/150/fade");
});
