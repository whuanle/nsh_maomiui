import { expect, open, test } from "nsh/test";
import { gridSelectionText } from "../src/framework/shell/data-grid";

const start = () => open("./platform-injection.fixture.tsx", { platform: "windows", width: 660, height: 1100 });

test("workbench notification activation uses injected preferences and the settings leave guard", async () => {
  const app = await open("./workbench-platform.fixture.tsx", { platform: "windows", width: 1280, height: 800 });
  await app.waitFor("Settings");
  await app.press("id:nav-settings");
  await app.press("id:settings-notifications");
  await app.press("Activate orders");
  await app.press("Keep editing");
  await app.waitFor("Withdrawn workbench.orders");
  expect(app.shows("id:settings-page")).toBe(true);
  await app.press("Activate orders");
  await app.press("Discard");
  await app.waitFor("id:orders-page");
});

test("notification probes, requests, delivery, withdrawal and press cleanup use one provider", async () => {
  const app = await start();
  await app.waitFor("prompt");
  await app.press("Send");
  await app.waitFor("result=default");
  await app.press("Allow");
  await app.waitFor("result=granted");
  await app.waitFor("available");
  await app.press("Send");
  await app.waitFor("result=submitted");
  await app.press("Press");
  await app.waitFor("pressed=test");
  await app.press("Press");
  await app.waitFor("pressed=updated-test");
  await app.press("Close");
  // The host can activate again between actions, triggering extra permission checks.
  const delivery = "press( check){2,} ask( check)+ show-test( check)* close-test";
  await app.waitFor("text:/^" + delivery + "( check)*$/");
  await app.press("Release");
  await app.waitFor("text:/^" + delivery + "( check)* off$/");
});

test("injected picker cancellation and denial keep the old file, then a successful selection replaces it", async () => {
  const app = await start();
  for (const count of [1, 2]) {
    await app.press("id:pick");
    await app.waitFor("picks=" + count + " error=none");
    expect(app.shows("old.txt")).toBe(true);
  }
  await app.press("id:pick");
  await app.waitFor("picks=3 error=ERR_ACCESS_DENIED");
  expect(app.shows("old.txt")).toBe(true);
  await app.press("id:pick");
  await app.waitFor("new.txt");
  expect(app.shows("old.txt")).toBe(false);
});

test("persistent state observes the injected store and layout preferences write to it", async () => {
  const app = await start();
  await app.waitFor("note=loaded");
  await app.press("Sync");
  await app.waitFor("note=synced");
  await app.press("Save");
  await app.waitFor('note={"version":1,"value":"draft"}');
  await app.press("Toggle");
  await app.waitFor('maomi.panels.v1.test={"sizes":[90,null],"collapsed":[true,false]}');
});

test("layout saves wait for a delayed write and recover after a rejected write", async () => {
  const app = await start();
  await app.press("Queue layout");
  expect(app.shows("layout writes=1")).toBe(true);
  await app.press("Resume layout");
  await app.waitFor("layout writes=3");
  await app.waitFor('maomi.panels.v1.test={"sizes":[90,null],"collapsed":[false,true]}');
});

test("the grid reads and writes the provider clipboard", async () => {
  const app = await start();
  await app.waitFor("Alice");
  await app.press("Alice");
  await app.press("Paste");
  await app.waitFor("edited=Jane,Rome");
  await app.press("Copy");
  await app.waitFor("copied=Alice");
});

test("grid copy requests only the reversed range at its absolute offset and escapes TSV fields", async () => {
  const calls: unknown[] = [];
  const text = await gridSelectionText({
    async selection() {
      return { range: { start: { row: 53, column: 0 }, end: { row: 51, column: 1 } } };
    },
    async dump(start, end) {
      calls.push([start, end]);
      return { headers: [], rows: [["line\nbreak", "A"], ["tab\tcell", "B"], ['a "quote"', "C"]] };
    },
  }, [{ key: "code", fixed: "right" }, { key: "text" }], 50, 1_000_000);
  expect(calls).toEqual([[51, 54]]);
  expect(text).toBe('"line\nbreak"\tA\n"tab\tcell"\tB\n"a ""quote"""\tC');
});

test("grid copy preserves unloaded rows and caps very large ranges at the native row limit", async () => {
  const text = await gridSelectionText({
    async selection() {
      return { range: { start: { row: 20, column: 0 }, end: { row: 900_000, column: 1 } } };
    },
    async dump(start, end) {
      expect([start, end]).toEqual([20, 100_020]);
      return { headers: [], rows: [["A", "B"]] };
    },
  }, [{ key: "name" }, { key: "city" }], 21, 1_000_000);
  expect(text?.startsWith("\t\nA\tB\n\t\n")).toBe(true);
  expect(text?.split("\n").length).toBe(100_000);
});
