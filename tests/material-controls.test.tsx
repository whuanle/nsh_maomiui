import { expect, open, test } from "nsh/test";
import { resolveStyle, styleTargets } from "maomi-ui";
import { checkProject, newProject, radius } from "../cases/theme-project";
import { contrastReport } from "../apps/theme-studio/theme-palette";

const desktop = { width: 740, height: 484, reducedMotion: true } as const;
const fixture = "./material-controls.fixture.tsx";

test("Material covers the built-in targets and keeps both palettes readable", () => {
  const project = newProject("material");
  checkProject(project);
  expect(radius(project, "Dialog")).toBe(28);
  expect(radius(project, "Menu")).toBe(4);
  for (const appearance of ["light", "dark"] as const) {
    const layers = resolveStyle(project.design.style!, { appearance, radius: 14, density: "comfortable" });
    expect(layers.map(layer => layer.name)).toEqual(["maomi", "material"]);
    const kit = layers.at(-1)!;
    for (const key of styleTargets) {
      const rule = kit.components![key];
      const parts = typeof rule === "function" ? rule({} as never) : rule;
      expect(Object.keys(parts ?? {}).length > 0).toBe(true);
    }
    const layout = kit.templates!.SwitchLayout!;
    expect(layout({ checked: false }, "comfortable").thumbWidth).toBe(16);
    expect(layout({ checked: true }, "comfortable").thumbWidth).toBe(24);
    expect(contrastReport(project, appearance).filter(row => row.ratio < 4.5).map(row => row.surface)).toEqual([]);
  }
});

test("Material fields keep their size, accessible names and values across focus and appearance changes", async () => {
  const app = await open(fixture, desktop);
  const layout = (key: string) => app.layout("id:" + key)!;
  const style = (key: string) => app.viewStyle("id:" + key)!;
  for (const key of ["apply", "tonal"]) expect(layout(key).height).toBe(40);
  for (const key of ["name", "address", "select"]) expect(layout(key).height).toBe(56);
  expect(layout("notes").height > 56).toBe(true);
  expect(layout("sync").width).toBe(52);
  expect(layout("sync").height).toBe(32);
  expect(style("apply").backgroundColor).toBe("#6750a4ff");
  expect(style("tonal").backgroundColor).toBe("#e8def8ff");
  expect(style("invalid").borderColors?.[2]).toBe("#b3261eff");
  expect(app.accessibility("id:name")?.name).toBe("Name");
  expect(style("name").borderWidths).toEqual([0, 0, 1, 0]);
  expect(style("address").borderWidths).toEqual([1, 1, 1, 1]);
  await app.type("id:name", "Draft");
  expect(layout("name").height).toBe(56);
  expect(style("name").borderWidths).toEqual([0, 0, 3, 0]);
  expect(style("name").borderColors?.[2]).toBe("#6750a4ff");
  await app.type("id:address", "Studio");
  expect(style("address").borderWidths).toEqual([3, 3, 3, 3]);
  await app.press("id:sync");
  await app.press("id:dark");
  expect(style("apply").backgroundColor).toBe("#d0bcffff");
  expect(style("tonal").backgroundColor).toBe("#4a4458ff");
  await app.press("id:contrast");
  expect(app.accessibility("id:sync")?.checked).toBe("false");
  expect(app.value("id:name")).toBe("Draft");
  expect(app.value("id:address")).toBe("Studio");
});

test("Material menu selection and dialog actions retain native keyboard and press handling", async () => {
  const app = await open(fixture, desktop);
  await app.press("id:select");
  await app.waitFor("role:option[Manual]");
  expect(app.layout("role:option[Manual]")?.height).toBe(56);
  await app.keyboard.press("down");
  await app.keyboard.press("enter");
  await app.waitFor("id:select >> text:Manual");
  await app.press("id:apply");
  await app.waitFor("id:dialog");
  const save = "id:dialog >> role:button[Save]";
  const cancel = "id:dialog >> role:button[Cancel]";
  expect(app.layout(save)!.x > app.layout(cancel)!.x).toBe(true);
  await app.press(save);
  expect(app.shows("id:dialog")).toBe(false);
});
