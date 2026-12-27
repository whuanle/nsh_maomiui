import { expect, open, test } from "nsh/test";
import { auditAccessibility } from "../src/framework/ui/accessibility";
import { createDiagnostics } from "../src/framework/shell/diagnostics";

test("timing keeps bounded history, preserves failures and isolates the diagnostics sink", async () => {
  const received: string[] = [];
  const log = createDiagnostics({ capacity: 2, onEvent(event) {
    received.push(event.name);
    throw new Error("Observer failed");
  } });
  const child = log.forWindow("child");
  log.record("ready");
  expect(await child.measure("read", async () => "private data")).toBe("private data");
  const failure = new Error("private details");
  let thrown: unknown;
  try { await child.measure("save", () => { throw failure; }); }
  catch (error) { thrown = error; }
  expect(thrown).toBe(failure);
  expect(received).toEqual(["ready", "read", "save"]);
  expect(log.events().map(item => item.status)).toEqual(["success", "failure"]);
  expect(log.events().every(item => item.windowId === "child" && item.durationMs! >= 0)).toBe(true);
  expect(JSON.stringify(log.events()).includes("private")).toBe(false);
  child.clear();
  expect(log.events()).toHaveLength(0);
  const forward = createDiagnostics({ capacity: 0, onEvent: async event => { received.push(event.name); } });
  forward.record("forward");
  expect(forward.events()).toHaveLength(0);
  expect(received.at(-1)).toBe("forward");
});

test("the semantic audit identifies unnamed controls, bad toggle state and incorrect levels", () => {
  expect(auditAccessibility(null)[0].code).toBe("missing-root");
  const issues = auditAccessibility({ name: "", children: [
    { name: " ", role: "button", children: [] },
    { name: "Auto save", role: "switch", checked: "mixed", children: [] },
    { name: "Choices", role: "checkbox", checked: "mixed", children: [] },
    { name: "Report", role: "header", level: 0, children: [] },
  ] });
  expect(issues.map(issue => issue.path + "/" + issue.code)).toEqual([
    "root.0/missing-name", "root.1/invalid-checked", "root.3/invalid-level",
  ]);
});

test("live preferences and diagnostics follow the actual window and page", async () => {
  const app = await open("./diagnostics.fixture.tsx", { platform: "windows", width: 600, height: 520 });
  await app.waitFor("page.enter/reports/event");
  expect(app.shows("window.open/reports/event")).toBe(true);
  expect(app.shows("font scale true")).toBe(true);
  expect(app.shows("screen reader boolean")).toBe(true);
  expect(auditAccessibility(app.accessibility("role:button[Reduce]"))).toEqual([]);
  await app.press("Measure");
  await app.waitFor("load/reports/success");
  await app.press("Reduce");
  await app.waitFor("duration 0");
  await app.waitFor("high contrast");
});
