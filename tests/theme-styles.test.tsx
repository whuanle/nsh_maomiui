import { expect, open, test } from "nsh/test";
import { componentStyles, composeComponentStyles, createPresetTheme, familyStyles, familyMembers, registerStyle, resolveStyle, styleChain, styleFamilies, styleTargets,
  type ComponentStyle } from "maomi-ui";
import { radius as inheritedRadius, exportProject, importProject, newProject, switchStyle, updateFamily, updateOverride, validDraft } from "../cases/theme-project";
import { projectKits } from "../cases/project-theme";

const mac = { id: "macos", version: 1 };

test("macOS keeps AppKit control sizes, multiline rows and live editing across appearances", async () => {
  const app = await open("./macos-controls.fixture.tsx", { width: 720, height: 550, reducedMotion: true });
  const layout = (id: string) => app.layout("id:" + id)!;
  for (const [size, height, field, track] of [["small", 20, 22, 44], ["medium", 24, 24, 54], ["large", 28, 24, 64]] as const) {
    expect(layout("button-" + size).height).toBe(height);
    expect(layout("field-" + size).height).toBe(field);
    expect(layout("select-" + size).height).toBe(height);
    expect(layout("switch-" + size).width).toBe(track);
    expect(layout("switch-" + size).height).toBe(height);
  }
  expect(layout("notes").height >= 3 * 18).toBe(true);
  await app.type("id:field-medium", "Studio");
  await app.press("id:switch-medium");
  await app.press("id:select-medium");
  await app.press("role:option[Hourly]");
  expect(app.viewStyle("id:dark")?.backgroundColor).toBe("#edededff");
  await app.press("id:dark");
  expect(app.viewStyle("id:dark")?.backgroundColor).toBe("#353536ff");
  expect(app.value("id:field-medium")).toBe("Studio");
  expect(app.shows("id:select-medium >> text:Hourly")).toBe(true);
  expect(app.accessibility("id:switch-medium")?.checked).toBe("true");
  await app.press("id:contrast");
  expect(app.count("id:combo:disclosure")).toBe(0);
  expect(app.value("id:field-medium")).toBe("Studio");
});

test("macOS combobox disclosure, clear action and custom suffix remain independent", async () => {
  const app = await open("./macos-controls.fixture.tsx", { width: 720, height: 550, reducedMotion: true });
  const clear = app.layout("role:button[Clear]")!;
  const arrow = app.layout("id:combo:disclosure")!;
  expect(clear.x + clear.width <= arrow.x).toBe(true);
  expect(app.count("id:custom:disclosure")).toBe(0);
  await app.press("id:combo:disclosure");
  await app.press("role:option[Hourly]");
  expect(app.value("id:query")).toBe("Hourly");
  await app.press("role:button[Clear]");
  expect(app.value("id:query")).toBe("");
});

test("every built-in target has a macOS rule and every family has real members", () => {
  for (const appearance of ["light", "dark"] as const) {
    const kit = resolveStyle(mac, { appearance, radius: 8, density: "standard" }).at(-1)!;
    for (const key of styleTargets) {
      const rule = kit.components![key];
      const parts = typeof rule === "function" ? rule({} as never) : rule;
      expect(Object.keys(parts ?? {}).length > 0).toBe(true);
    }
  }
  for (const family of styleFamilies) expect(familyMembers(family).length > 0).toBe(true);
  expect(familyMembers("fields").map(e => e.target + "." + e.slot)).toContain("Select.triggerClass");
  expect(familyMembers("menus").map(e => e.target + "." + e.slot)).toContain("Select.popupClass");
});

test("authors can compose family rules, preset geometry and individual parts without replacing sibling slots", () => {
  const fields = familyStyles("fields", "border-[2px]");
  const rules = composeComponentStyles(fields, familyStyles("menus", "shadow-md"),
    { Select: { triggerClass: "rounded-[11px]", labelClass: "font-bold" } });
  const select = rules.Select;
  const applied = typeof select === "function" ? select({} as never) : select;
  expect(applied?.popupClass).toBe("shadow-md");
  expect(applied?.triggerClass).toBe("border-[2px] rounded-[11px]");
  expect(applied?.labelClass).toBe("font-bold");
  const theme = createPresetTheme("macos", () => ({ components: fields }));
  const field = theme.components?.TextField;
  const part = typeof field === "function" ? field({} as never) : field;
  expect(part?.class).toContain("border-[2px]");
  expect(part?.class).toContain("rounded-[8px]");
  expect(part?.labelClass).toContain("font-medium");
});

test("style references pin versions, reject conflicting registrations and keep unknown styles intact", () => {
  const base = newProject();
  base.theme.name = "macos";
  expect(projectKits(base, "light").some(k => k.name === "macos")).toBe(false);
  const brand: ComponentStyle = { id: "brand", version: 4, label: "Brand", extends: mac, create: () => ({}) };
  const child = { ...brand, id: "brand.alt", extends: brand };
  const missing = switchStyle(base, child);
  const initial = componentStyles().length;
  const unavailable = () => {
    expect(styleChain(child)).toBe(undefined);
    expect(projectKits(missing, "dark")[0].name).toBe("maomi");
  };
  unavailable();
  const remove = registerStyle(brand);
  const unregister = registerStyle(child);
  try {
    expect(styleChain(child)?.map(s => s.id)).toEqual(["maomi", "macos", "brand", "brand.alt"]);
    expect(styleChain({ ...brand, version: 5 })).toBe(undefined);
    for (const invalid of [brand, { ...child, version: 3, extends: child }, { ...brand, version: 2, extends: { id: "missing", version: 1 } }]) {
      let rejected = false;
      try { registerStyle(invalid); } catch { rejected = true; }
      expect(rejected).toBe(true);
    }
    remove();
    unavailable();
    const json = exportProject({ baseline: base, current: missing }, "full");
    expect(JSON.parse(json).values.design.style).toEqual({ id: "brand.alt", version: 4 });
    expect(importProject(json, base, "replace")).toEqual(missing);
  } finally { unregister(); remove(); }
  expect(componentStyles().length).toBe(initial);
});

test("style, family and custom slots round-trip without executing unregistered extensions", () => {
  const baseline = newProject("material");
  let current = switchStyle(baseline, mac);
  current = updateFamily(current, "fields", { radius: 15, background: "var(--card)", shadow: "sm" });
  current = updateOverride(current, "Slider", "rangeClass", { background: "#ffcc00" });
  current.design.overrides["custom:vendor.Card"] = { radius: 9, parts: { titleClass: { weight: "600" } } };
  expect(current.theme).toEqual(baseline.theme);
  expect(current.design.density).toBe("comfortable");
  for (const kind of ["full", "patch"] as const) {
    const json = exportProject({ baseline, current }, kind);
    const parsed = importProject(json, baseline, "merge");
    expect(parsed).toEqual(current);
    expect(projectKits(parsed, "light").some(k => k.components?.["custom:vendor.Card"])).toBe(false);
  }
  const cleared = updateFamily(current, "fields");
  expect(cleared.design.families).toBe(undefined);
  const patch = exportProject({ baseline: current, current: cleared }, "patch");
  expect(importProject(patch, current, "merge")).toEqual(cleared);
  for (const bad of [{ style: {} }, { style: { ...mac, version: 0 } }, { style: { ...mac, create: "fn" } },
    { style: { id: "../mac", version: 1 } }, { families: { bad: {} } }, { primaryPill: 1 },
    { families: { fields: { radius: -1 } } }, { families: { fields: { background: "var(--bad)" } } },
    { families: { fields: { active: "#abcdef" } } }, { families: { fields: { shadow: "bogus" } } }]) {
    expect(validDraft({ baseline, current: { ...current, design: { ...current.design, ...bad } } })).toBe(false);
  }
});

test("parent, team, family, local, scoped exclusion and instance cascade on real components", async () => {
  const app = await open("./style-inheritance.fixture.tsx", { width: 700, height: 920, reducedMotion: true });
  const click = (key: string) => app.press("id:" + key);
  const radius = (key: string) => app.viewStyle("id:" + key)?.cornerRadii?.[0] ?? 0;
  const bg = (key: string) => app.viewStyle("id:" + key)?.backgroundColor;
  expect(app.texts("id:layers")).toEqual(["macos/team"]);
  expect(radius("save")).toBe(12);
  expect(inheritedRadius(newProject("macos"), "Dialog")).toBe(16);
  expect(radius("group")).toBe(10);
  expect(radius("excluded")).toBe(8);
  await app.type("id:field", "User input");
  await click("toggle");
  await click("families");
  expect(radius("save")).toBe(17);
  expect(radius("group")).toBe(15);
  expect(radius("field")).toBe(13);
  expect(bg("save")).toBe("#778899ff");
  expect(radius("underline")).toBe(0);
  expect(app.viewStyle("id:invalid")?.borderColors?.[0]).toBe("#cc3028ff");
  await click("locals");
  expect(app.texts("id:layers")).toEqual(["macos/team/family:actions/project:overrides"]);
  expect(radius("save")).toBe(19);
  expect(radius("field")).toBe(3);
  expect(radius("group")).toBe(6);
  expect(bg("save")).toBe("#775522ff");
  expect(bg("danger")).toBe("#cc3028ff");
  expect(bg("busy")).toBe("#efeff2ff");
  expect(radius("excluded")).toBe(8);
  expect(radius("own")).toBe(4);
  await click("save");
  await app.waitFor("id:team-dialog");
  expect(app.texts("id:dialog-classes")[0]).toContain("rounded-[16px]");
  await app.keyboard.press("escape");
  await click("clear");
  expect(radius("save")).toBe(17);
  await click("contrast");
  expect(app.texts("id:base")).toEqual(["default"]);
  expect(bg("save")).toBe("#ffff00ff");
  await click("contrast");
  expect(app.texts("id:base")).toEqual(["macOS"]);
  await click("square");
  expect(radius("save")).toBe(17);
  expect(radius("field")).toBe(3);
  expect(app.value("id:field")).toBe("User input");
  expect(app.accessibility("id:toggle")?.checked).toBe("false");
});
