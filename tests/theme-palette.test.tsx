import { expect, test } from "nsh/test";
import { checkProject, colors, exportProject, importProject, isHex, newProject, partStyle, updateOverride, validDraft } from "../cases/theme-project";
import { colorSlots, mainPart, partsFor, targets } from "../cases/theme-components";
import { palette, projectStyles } from "../cases/project-theme";
import { contrast, contrastReport, moods, recolor, schemes, seeds, type PaletteOptions } from "../apps/theme-studio/theme-palette";

const options: PaletteOptions = { mode: "light", both: true, mood: "balanced", locked: [] };

test("each seed and style produces two complete, readable palettes with five distinct chart colors", () => {
  const source = newProject();
  expect(colors.length).toBe(24);
  expect(contrast("#000000", "#ffffff")).toBe(21);
  for (const [, , , seed] of seeds) {
    const tints = new Set<string>();
    for (const mood of moods) {
      const result = recolor(source, { ...options, mood }, seed);
      checkProject(result);
      tints.add(palette(result, "light")("accent"));
      for (const mode of schemes) {
        const color = palette(result, mode);
        expect(colors.every(key => isHex(color(key)))).toBe(true);
        expect(color("ring")).toBe(color("primary"));
        expect(color("chart-1")).toBe(color("primary"));
        expect(new Set([1, 2, 3, 4, 5].map(i => color("chart-" + i))).size).toBe(5);
        expect(contrast(color("foreground"), color("background")) > 12).toBe(true);
        expect(contrastReport(result, mode).every(row => row.ratio >= 4.5)).toBe(true);
      }
    }
    expect(tints.size).toBe(3);
  }
  expect(source).toEqual(newProject());
});

test("generation preserves the active seed, per-mode locks, custom variables and non-color settings", () => {
  const source = newProject("macos");
  source.theme.cssVars.light.extra = "#012345";
  source.theme.cssVars.dark.primary = "#d78fc2";
  source.theme.cssVars.light["chart-1"] = "var(--primary)";
  source.design.overrides.Switch = { checked: "var(--primary)" };
  const result = recolor(source, { ...options, mode: "dark", locked: ["light.chart-1", "dark.card"] }, "primary");
  expect(result.theme.cssVars.dark.primary).toBe("#d78fc2");
  expect(result.theme.cssVars.dark.card).toBe(source.theme.cssVars.dark.card);
  expect(result.theme.cssVars.light.extra).toBe("#012345");
  expect(result.theme.cssVars.light["chart-1"]).toBe(source.theme.cssVars.light.primary);
  expect(result.theme.cssVars.light.primary === source.theme.cssVars.light.primary).toBe(false);
  expect(result.theme.cssVars.theme).toEqual(source.theme.cssVars.theme);
  expect(result.design).toEqual(source.design);
  expect(result.theme.name).toBe(source.theme.name);
  const single = recolor(result, { ...options, both: false }, "#343434");
  expect(single.theme.cssVars.dark).toEqual(result.theme.cssVars.dark);
  expect(single.theme.cssVars.light.primary).toBe("#343434");
  for (const seed of ["#000000", "#ffffff", "#20202080", "#ffffff00"]) {
    source.theme.cssVars.light.primary = seed;
    const generated = recolor(source, options, "primary");
    expect(generated.theme.cssVars.light.primary).toBe(seed);
    for (const mode of schemes) expect(contrastReport(generated, mode).every(pair => pair.ratio >= 4.5)).toBe(true);
    checkProject(generated);
  }
});

test("contrast repair measures alpha, fixes only failing text and respects locked references", () => {
  const source = newProject();
  const light = source.theme.cssVars.light;
  light.background = "#ffffff";
  light.foreground = "#00000000";
  light.primary = "#00000080";
  light["primary-foreground"] = "#7f7f7f";
  const report = contrastReport(source, "light");
  expect(report.find(row => row.surface === "background")!.ratio).toBe(1);
  expect(report.find(row => row.surface === "primary")!.ratio).toBe(1);
  const repaired = recolor(source, { ...options, both: false, locked: ["light.card-foreground"] });
  expect(repaired.theme.cssVars.dark).toEqual(source.theme.cssVars.dark);
  expect(repaired.theme.cssVars.light.primary).toBe(light.primary);
  expect(repaired.theme.cssVars.light["card-foreground"]).toBe("#00000000");
  expect(repaired.theme.cssVars.light["popover-foreground"]).toBe("var(--foreground)");
  expect(contrastReport(repaired, "light").filter(row => row.ratio < 4.5).map(row => row.surface)).toEqual(["card"]);
  const fixed = recolor(repaired, options);
  expect(contrastReport(fixed, "light").every(row => row.ratio >= 4.5)).toBe(true);
  expect(recolor(fixed, options)).toEqual(fixed);
  const locked = recolor(fixed, { ...options, locked: ["light.popover-foreground"] });
  expect(locked).toEqual(fixed);
});

test("a locked primary originally linked to the focus ring does not create a circular palette", () => {
  const source = newProject();
  source.theme.cssVars.light.primary = "var(--ring)";
  source.theme.cssVars.light.ring = "#000000";
  const result = recolor(source, { ...options, locked: ["light.primary"] }, "#ad5511");
  checkProject(result);
  expect(result.theme.cssVars.light.primary).toBe("#000000");
  expect(palette(result, "light")("ring")).toBe("#000000");
});

test("all registered component parts round-trip through patches and resolve linked tokens in each mode", () => {
  const baseline = newProject();
  let current = baseline;
  for (const name of targets) for (const part of partsFor(name)) {
    current = updateOverride(current, name, part, { [colorSlots(name, part)[0]]: "var(--primary)" });
  }
  expect(targets.length).toBe(64);
  expect(targets.flatMap(partsFor).length).toBe(282);
  expect(validDraft({ baseline, current })).toBe(true);
  const draft = { baseline, current };
  for (const kind of ["full", "patch"] as const) {
    expect(importProject(exportProject(draft, kind), baseline, "merge")).toEqual(current);
  }
  for (const mode of schemes) {
    const styles = projectStyles(current, mode);
    for (const name of targets) {
      const style = styles[name];
      const applied = typeof style === "function" ? style({} as never) : style;
      for (const part of partsFor(name)) {
        const classes = (applied as Record<string, string>)[part];
        expect(classes.includes(palette(current, mode)("primary"))).toBe(true);
      }
    }
  }
  expect(projectStyles(current, "highContrast").Switch).toBe(undefined);
  expect(baseline).toEqual(newProject());
});

test("clearing parts removes empty overrides and imported styles reject unknown states and slots", () => {
  const baseline = newProject();
  const target = "Switch";
  const a = updateOverride(baseline, target, mainPart(target), { checked: "var(--primary)" });
  const b = updateOverride(a, target, "thumbClass", { background: "#7845c9", radius: 13 });
  const c = updateOverride(b, target, "thumbClass", { background: undefined, radius: undefined });
  expect(partStyle(b, target, "thumbClass").radius).toBe(13);
  expect(c).toEqual(a);
  expect(updateOverride(c, target)).toEqual(baseline);
  const patch = exportProject({ baseline: b, current: baseline }, "patch");
  expect(importProject(patch, b, "merge")).toEqual(baseline);
  for (const style of [{ checked: "var(--missing)" }, { radius: 97 }, { selected: "#123456" },
    { parts: { fakeClass: {} } }, { parts: { thumbClass: { checked: "#123456" } } },
    { parts: { labelClass: { shadow: "lg" } } }, { parts: { trackClass: { radius: 4 } } }]) {
    const current = newProject();
    Object.assign(current.design.overrides, { Switch: style });
    expect(validDraft({ baseline, current })).toBe(false);
  }
});
