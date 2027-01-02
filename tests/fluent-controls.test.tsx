import { expect, open, test } from "nsh/test";
import { resolveStyle, styleTargets } from "maomi-ui";
import { checkProject, newProject, radius } from "../cases/theme-project";
import { contrastReport } from "../apps/theme-studio/theme-palette";

const desktop = { width: 740, height: 484, platform: "windows", reducedMotion: true } as const;
const fixture = "./fluent-controls.fixture.tsx";

test("Fluent defines all built-in styles and two readable palettes", () => {
  const project = newProject("fluent");
  checkProject(project);
  expect(radius(project, "Button")).toBe(4);
  expect(radius(project, "Dialog")).toBe(8);
  expect(radius(project, "Tooltip")).toBe(4);
  for (const appearance of ["light", "dark"] as const) {
    const layers = resolveStyle(project.design.style!, { appearance, radius: 4, density: "standard" });
    expect(layers.map(layer => layer.name)).toEqual(["maomi", "fluent"]);
    const sheet = layers.at(-1)!.components!;
    for (const key of styleTargets) {
      const rule = sheet[key];
      const parts = typeof rule === "function" ? rule({} as never) : rule;
      expect(Object.keys(parts ?? {}).length > 0).toBe(true);
    }
    expect(contrastReport(project, appearance).filter(row => row.ratio < 4.5).map(row => row.surface)).toEqual([]);
  }
});

test("Fluent uses WinUI dimensions and a two-pixel focus edge while respecting user styles and input state", async () => {
  const app = await open(fixture, desktop);
  const layout = (key: string) => app.layout("id:" + key)!;
  const style = (key: string) => app.viewStyle("id:" + key)!;
  for (const key of ["apply", "cancel", "select", "name", "combo"]) expect(layout(key).height).toBe(32);
  expect(layout("sync").width).toBe(40);
  expect(layout("sync").height).toBe(20);
  expect(layout("notes").height > 60).toBe(true);
  expect(layout("progress").height).toBe(4);
  expect(style("apply").cornerRadii?.[0]).toBe(4);
  expect(style("apply").backgroundColor).toBe("#005fb8ff");
  expect(style("cancel").backgroundColor).toBe("#fdfdfdff");
  expect(style("reset").backgroundColor).toBe("#c42b1cff");
  expect(style("invalid").borderColors?.[2]).toBe("#c42b1cff");
  expect(style("underline").cornerRadii?.[0] ?? 0).toBe(0);
  expect(style("custom").cornerRadii?.[0]).toBe(11);
  expect(style("name").borderWidths).toEqual([1, 1, 1, 1]);
  await app.type("id:name", "Draft");
  expect(style("name").borderWidths).toEqual([1, 1, 2, 1]);
  expect(style("name").borderColors?.[2]).toBe("#005fb8ff");
  await app.press("id:sync");
  await app.press("id:dark");
  expect(style("apply").backgroundColor).toBe("#60cdffff");
  expect(style("custom").backgroundColor).toBe("#654321ff");
  await app.press("id:compact");
  for (const key of ["apply", "name", "select"]) expect(layout(key).height).toBe(24);
  expect(app.accessibility("id:sync")?.checked).toBe("false");
  await app.press("id:contrast");
  expect(app.count("id:combo:disclosure")).toBe(0);
  expect(app.value("id:name")).toBe("Draft");
});

test("Fluent selection marks preserve keyboard navigation, editable disclosure and dialog actions", async () => {
  const app = await open(fixture, desktop);
  await app.press("id:select");
  await app.waitFor("role:option[Manual]");
  await app.keyboard.press("down");
  await app.keyboard.press("enter");
  await app.waitFor("id:select >> text:Manual");
  expect(app.count("id:custom-combo:disclosure")).toBe(0);
  const clear = app.layout("role:button[Clear]")!;
  expect(clear.x + clear.width <= app.layout("id:combo:disclosure")!.x).toBe(true);
  await app.press("id:combo:disclosure");
  await app.press("role:option[Automatic]");
  expect(app.value("id:query")).toBe("Automatic");
  await app.press("role:button[Clear]");
  expect(app.value("id:query")).toBe("");
  await app.press("id:apply");
  await app.waitFor("id:dialog");
  const action = (label: string) => app.layout("id:dialog >> role:button[" + label + "]")!;
  expect(action("Save").x < action("Cancel").x).toBe(true);
  expect(action("Save").width).toBe(action("Cancel").width);
  await app.keyboard.press("escape");
  expect(app.shows("id:dialog")).toBe(false);
});
