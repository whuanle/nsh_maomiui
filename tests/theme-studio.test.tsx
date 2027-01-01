import { expect, open, test } from "nsh/test";
import { differences, exportProject, importProject, newProject, radius, validDraft } from "../cases/theme-project";
import { palette } from "../cases/project-theme";
import { themeHistory } from "../apps/theme-studio/theme-session";

const studio = "../apps/theme-studio/App.tsx";

test("standalone studio opens directly into the editor and restores the saved draft", async () => {
  const options = { width: 1120, height: 846, reducedMotion: true };
  const app = await open(studio, options);
  await app.waitFor("id:theme-name");
  expect(app.count("id:studio-workspace >> id:theme-studio")).toBe(1);
  expect(app.count("id:component-showcase")).toBe(0);
  expect(app.count("id:gallery-code")).toBe(0);
  await app.press("id:theme-new-macos");
  await app.press("id:theme-color-2");
  await app.press("id:theme-section-motion");
  expect(app.shows("id:theme-motion-source")).toBe(true);
  for (const checked of ["true", "false"]) {
    await app.press("id:theme-reduce");
    expect(app.accessibility("id:theme-reduce")?.checked).toBe(checked);
    expect(app.texts("id:draft-timing")[0]).toBe("0 ms");
  }
  await app.press("id:theme-save");
  await app.waitFor("已保存");
  const storage = app.storage();
  app.dispose();

  const reopened = await open(studio, { ...options, storage });
  await reopened.waitFor("id:theme-name");
  expect(reopened.value("id:theme-name")).toBe("macos");
  expect(reopened.viewStyle("id:draft-open")?.backgroundColor).toBe("#7845c9ff");
  await reopened.press("id:theme-section-file");
  const patch = reopened.value("id:theme-output")!;
  expect(JSON.parse(patch).values.theme.cssVars.light.primary.toLowerCase()).toBe("#7845c9");
  await reopened.press("id:theme-copy");
  await reopened.waitUntil(() => reopened.clipboard() === patch);
});

test("full, raw and incremental themes preserve app-specific settings and can remove an override", () => {
  const source = newProject("minimal");
  source.design.overrides.Dialog.radius = 18;
  const base = importProject('{"cssVars":{"light":{"brand":"#123456"}},"company":{"icon":"fern"}}', source, "merge");
  const current = importProject(JSON.stringify({ version: 1, kind: "patch", values: {
    theme: { cssVars: { theme: { radius: "26px" }, dark: { primary: "#aa55cc" } } },
    design: { overrides: { Dialog: { radius: null }, TextField: { radius: 7 } } },
  } }), base, "merge");
  expect(radius(base, "Dialog")).toBe(18);
  expect(radius(current, "Dialog")).toBe(26);
  expect(radius(current, "TextField")).toBe(7);
  const draft = { baseline: base, current };
  const patch = exportProject(draft, "patch");
  expect(patch.includes("brand")).toBe(false);
  expect(patch.includes("company")).toBe(false);
  expect(patch.includes('"radius": null')).toBe(true);
  expect(importProject(patch, base, "merge")).toEqual(current);
  const raw = exportProject(draft, "native");
  expect(JSON.parse(raw).company.icon).toBe("fern");
  expect(importProject(raw, newProject(), "replace").theme).toEqual(current.theme);
  expect(importProject(exportProject(draft, "full"), newProject(), "replace")).toEqual(current);
  expect(palette(current, "dark")("primary")).toBe("#aa55cc");
  expect(palette(current, "light")("card-foreground")).toBe(current.theme.cssVars.light.foreground);
});

test("invalid files, circular tokens, unsafe keys, inconsistent ranges and oversized documents stay out of the draft", () => {
  const source = newProject();
  const draft = { baseline: source, current: source };
  const history = themeHistory(() => draft, () => { throw Error("unexpected mutation"); });
  for (const text of ["{", "null", "[]", "{}", '{"cssVars":null}', '{"version":2,"kind":"patch","values":{}}',
    '{"cssVars":{"dark":{"background":"red;"}}}', '{"cssVars":{"light":{"primary":3}}}', '{"cssVars":{"theme":{"radius":"-8px"}}}',
    '{"cssVars":{"dark":{"foreground":"var(--card-foreground)"}}}', '{"cssVars":{},"__proto__":{}}',
    '{"version":1,"kind":"patch","values":{"design":{"overrides":{"Button":{"radius":99}}}}}',
    '{"version":1,"kind":"patch","values":{"design":{"glass":{"fillOpacity":1.1}}}}',
    '{"version":1,"kind":"patch","values":{"design":{"glass":{"tint":"#00000099"}}}}',
    '{"version":1,"kind":"patch","values":{"design":{"speed":0}}}',
    '{"version":1,"kind":"patch","values":{"design":{"stops":[]}}}',
    '{"version":1,"kind":"patch","values":{"design":{"constructor":{}}}}',
    '{"cssVars":{}}' + " ".repeat(524288)]) {
    let invalid = false;
    try { history.preview(text, "replace"); } catch { invalid = true; }
    expect(invalid).toBe(true);
  }
  expect(history.canUndo()).toBe(false);
  expect(validDraft({ baseline: source, current: {} })).toBe(false);
  expect(validDraft(draft)).toBe(true);
});

test("staged import detects concurrent edits and keeps both sides of undo and redo", () => {
  const baseline = newProject("macos");
  let draft = { baseline, current: newProject("material") };
  const history = themeHistory(() => draft, value => { draft = value; });
  const text = '{"cssVars":{"theme":{"radius":"10px"}}}';
  const preview = history.preview(text, "merge");
  expect(preview.changes.length).toBe(1);
  expect(preview.changes[0].conflict).toBe(true);
  history.edit(newProject("fluent"));
  let stale = false;
  try { preview.apply(); } catch { stale = true; }
  expect(stale).toBe(true);
  history.preview(text, "replace").apply();
  expect(radius(draft.baseline)).toBe(10);
  history.undo();
  expect(radius(draft.baseline)).toBe(8);
  expect(radius(draft.current)).toBe(4);
  history.redo();
  expect(radius(draft.current)).toBe(10);
  expect(differences(draft, draft.current).length).toBe(0);
});

test("scoped preview inherits radius until a local edit, reset reattaches and draft remains editable after an invalid file", async () => {
  const app = await open(studio, { width: 1060, height: 870 });
  await app.press("id:theme-new-macos");
  await app.press("id:theme-section-override");
  await app.press("id:theme-target-Button");
  async function increment(id: string) {
    await app.type("id:theme-" + id + "-value", "");
    await app.keyboard.press(id === "override" ? "up" : "down");
    await app.keyboard.press("enter");
  }
  await increment("override");
  await app.press("id:theme-section-color");
  await increment("radius");
  const values = () => app.texts("id:draft-values")[0];
  expect(values().includes("Global 7 px")).toBe(true);
  expect(values().includes("Button 9 px")).toBe(true);
  expect(app.viewStyle("id:draft-open")?.cornerRadii?.[0]).toBe(9);
  await app.press("id:theme-section-override");
  await app.press("id:theme-override-reset");
  expect(app.viewStyle("id:draft-open")?.cornerRadii?.[0]).toBe(7);
  await app.press("id:theme-undo");
  expect(values().includes("Button 9 px")).toBe(true);
  await app.press("id:theme-redo");
  expect(values().includes("Button 7 px")).toBe(true);
  await app.press("id:theme-section-glass");
  await app.press("id:theme-glass-dialog");
  await app.press("id:draft-open");
  await app.waitFor("id:draft-dialog-glass");
  await app.keyboard.press("escape");
  await app.press("id:theme-compare");
  expect(app.texts("id:original-values")[0].includes("Global 8 px")).toBe(true);
  await app.press("id:theme-section-file");
  await app.type("id:theme-input", "broken");
  await app.press("id:theme-merge");
  expect(app.shows("id:theme-apply")).toBe(false);
  expect(values().includes("Global 7 px")).toBe(true);
  expect(app.value("id:theme-output")?.includes("glassDialog")).toBe(true);
});

test("control timing round trips without invalidating older projects or accepting unsafe durations", () => {
  const base = newProject();
  const current = newProject();
  delete base.design.control;
  expect(validDraft({ baseline: base, current: base })).toBe(true);
  current.design.control = 690;
  for (const format of ["patch", "full"] as const) {
    const imported = importProject(exportProject({ baseline: base, current }, format), base, "merge");
    expect(imported.design.control).toBe(690);
  }
  current.design.control = 9000;
  expect(validDraft({ baseline: base, current })).toBe(false);
});

test("theme motion updates the live desktop gauge while preserving its last reading", async () => {
  const app = await open(studio, { width: 1180, height: 900, reducedMotion: false });
  await app.press("id:theme-new-macos");
  await app.press("id:theme-section-motion");
  await app.waitFor("id:draft-update");
  await app.press("id:draft-update");
  await app.waitFor("91%");
  const timing = () => app.texts("id:draft-timing")[0];
  expect(timing()).toBe("280 ms");
  await app.type("id:theme-control-value", "");
  await app.keyboard.press("up");
  await app.keyboard.press("enter");
  expect(timing()).toBe("290 ms");
  await app.press("id:theme-reduce");
  expect(timing()).toBe("0 ms");
  expect(app.shows("91%")).toBe(true);
  await app.press("id:draft-update");
  await app.waitFor("32%");
});
