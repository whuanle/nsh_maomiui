import { expect, open, test, type App } from "nsh/test";
import { findComponents, galleryMenu, showcaseGroups } from "../src/workbench/pages/showcaseCatalog";

// The editor holds an unmodified file. Check the bounds shown to the reader
// independently of the generator so neighboring cards cannot share a target.
function focusedCode(app: App) {
  const label = app.texts("id:gallery-location").join("");
  const match = /^L(\d+)–(\d+)$/.exec(label);
  if (!match) throw Error("Missing example location: " + label);
  const lines = app.value("id:gallery-source")!.split(/\r?\n/);
  return lines.slice(Number(match[1]) - 1, Number(match[2])).join("\n").trim();
}

test("Gallery builds a collapsible sidebar from all examples and keeps search out of the content", async () => {
  const ids = galleryMenu.flatMap(section => section.groups.map(group => group.id));
  expect(ids.sort()).toEqual(showcaseGroups.map(group => group.id).sort());
  const app = await open("../Gallery.tsx", { width: 1200, height: 760 });
  expect(app.shows("id:gallery-sidebar >> id:playground-search")).toBe(true);
  expect(app.count("id:component-showcase >> id:playground-search")).toBe(0);
  expect(app.count("id:playground-index")).toBe(0);
  expect(app.count("id:playground-components")).toBe(0);
  for (const section of galleryMenu) {
    expect(app.shows("id:gallery-category-" + section.id)).toBe(true);
    expect(app.shows("id:gallery-nav-" + section.groups[0].id)).toBe(section.id === "controls");
  }
  await app.type("id:playground-input", "draft");
  await app.press("id:gallery-category-controls");
  expect(app.shows("id:gallery-nav-basics")).toBe(false);
  await app.press("id:gallery-category-charts");
  expect(app.shows("id:gallery-nav-explorer")).toBe(true);
  expect(app.value("id:playground-input")).toBe("draft");
  await app.type("id:playground-search", "图表与监控");
  expect(app.shows("id:gallery-results >> id:gallery-nav-plot")).toBe(true);
  expect(app.shows("id:gallery-nav-basics")).toBe(false);
  await app.press("id:playground-clear");
  expect(app.shows("id:gallery-nav-explorer")).toBe(true);
  await app.type("id:playground-search", "基础与状态");
  await app.press("id:gallery-nav-basics");
  expect(app.accessibility("id:gallery-nav-basics")?.selected).toBe(true);
  expect(app.value("id:playground-input")).toBe("draft");
  await app.type("id:playground-search", "滑块");
  await app.keyboard.press("enter");
  await app.waitFor("id:gallery-tree >> id:gallery-nav-input");
  expect(app.accessibility("id:gallery-nav-input")?.selected).toBe(true);
  expect(app.value("id:playground-search")).toBe("");
  await app.press("id:gallery-code-Slider");
  await app.waitFor("id:gallery-source");
  expect(app.count("id:playground-components")).toBe(0);
  expect(focusedCode(app)).toContain("<Slider");
  expect(focusedCode(app)).toContain("<Progress");
  expect(focusedCode(app).includes("<OtpInput")).toBe(false);
  expect(app.value("id:gallery-source")).toContain("const committed = signal(");
  expect(app.value("id:gallery-source")).toContain("function exampleState(");
});

test("each card has its own code and docs below the example and the reader preserves drafts", async () => {
  const app = await open("../Gallery.tsx", { width: 1200, height: 760 });
  const cards = [["primitives", "Avatar"], ["controls", "Checkbox"], ["composites", "Dialog"]];
  expect(app.count("id:gallery-code")).toBe(0);
  expect(app.count("id:component-showcase >> id:gallery-reset")).toBe(0);
  expect(app.count("id:component-showcase >> id:playground-styles")).toBe(0);
  expect(app.texts("id:app-root").some(text => /\d+\.\d+\.\d+/.test(text))).toBe(false);
  await app.type("id:playground-input", "draft");
  const before = app.layout("id:playground-input");
  for (const [id, name] of cards) {
    const card = "id:playground-" + id + " >> ";
    expect(app.count(card + "id:gallery-docs-" + name)).toBe(1);
    await app.press(card + "id:gallery-code-" + name);
    await app.waitFor("id:gallery-source");
    expect(app.accessibility("role:tab[BasicsExample.tsx]")?.selected).toBe(true);
    expect(app.value("id:gallery-source")).toContain("function useBasicsExample");
    expect(app.value("id:gallery-source")).toContain("const dialogOpen = signal(false)");
    const code = focusedCode(app);
    for (const [, component] of cards) expect(code.includes("<" + component + " ")).toBe(component === name);
    expect(code.includes("props.footer")).toBe(false);
    expect(app.layout("id:playground-input")).toEqual(before);
    if (name === "Checkbox") {
      expect(app.count("id:gallery-tabs >> role:tab")).toBe(1);
      expect(app.count("role:tab[ApplicationI18n.tsx]")).toBe(0);
      expect(app.count("role:tab[App.tsx]")).toBe(0);
      expect(app.layout("id:gallery-tabs")?.y).toBe(app.layout("id:gallery-close-code")?.y);
      await app.keyboard.press("escape");
    } else await app.press("id:gallery-close-code");
    await app.waitFor("id:gallery-reader", { state: "gone" });
    expect(app.value("id:playground-input")).toBe("draft");
  }
  await app.press("id:gallery-tools");
  await app.press("id:gallery-reset");
  expect(app.value("id:playground-input")).toBe("");
});

test("the button matrix opens its full implementation and keeps single-button copy separate", async () => {
  const app = await open("../Gallery.tsx", { width: 1200, height: 760 });
  await app.press("id:gallery-nav-buttons");
  await app.press("id:button-cyan-outlined");
  await app.press("id:button-palette");
  await app.press("role:option[volcano]");
  expect(app.texts("id:button-selection")).toEqual(["volcano · outlined"]);
  await app.press("id:gallery-copy-Button");
  await app.waitUntil(() => app.clipboard() === '<Button color="volcano" variant="outlined" label="Outlined" />');
  await app.press("id:gallery-code-Button");
  await app.waitFor("id:gallery-source");
  expect(app.count("id:gallery-tabs >> role:tab")).toBe(2);
  expect(app.accessibility("role:tab[ControlExamples.tsx]")?.selected).toBe(true);
  const full = app.value("id:gallery-source")!;
  expect(full).toContain("export function ButtonExample(");
  const code = focusedCode(app);
  for (const part of ["const colors", "const variants", "variants.map", "colors.map(row)", "row(last())",
    "button-palette", "changeColor", "selected.set", "onPress"]) expect(code).toContain(part);
  expect(code.includes("button-tailwind")).toBe(false);
  await app.press("id:gallery-location");
  await app.press("id:gallery-copy");
  await app.waitUntil(() => app.clipboard() === full);
  await app.press("id:gallery-close-code");
  await app.press("id:gallery-code-Tailwind");
  await app.waitFor("id:gallery-source");
  expect(app.value("id:gallery-source")).toBe(full);
  expect(focusedCode(app)).toContain('testID="button-tailwind"');
  expect(focusedCode(app).includes("button-palette")).toBe(false);
});

test("the narrow Gallery keeps example actions beside the menu and preserves the draft", async () => {
  const app = await open("../Gallery.tsx", { width: 650, height: 720 });
  await app.type("id:playground-input", "draft");
  expect(app.count("id:gallery-docs-Dialog")).toBe(1);
  await app.press("id:gallery-tools");
  await app.press("id:playground-styles");
  await app.waitFor("id:style-lab");
  expect(app.value("id:playground-input")).toBe("draft");
});

test("nested chart examples load their own source file and preserve the selected tab", async () => {
  const app = await open("../Gallery.tsx", { width: 1200, height: 760 });
  await app.press("id:gallery-category-charts");
  await app.press("id:gallery-nav-plotStudio");
  await app.press("id:plot-tab-explore");
  await app.press("id:gallery-code-GaugePlot");
  await app.waitFor("id:gallery-source");
  expect(app.accessibility("role:tab[plot-explorer.tsx]")?.selected).toBe(true);
  const gauge = focusedCode(app);
  expect(gauge.startsWith("<GaugePlot ")).toBe(true);
  expect(gauge.includes("<ComboPlot")).toBe(false);
  expect(app.value("id:gallery-source")).toContain("function PlotExplorer(");
  await app.press("role:tab[plot-export.tsx]");
  await app.waitUntil(() => !!app.value("id:gallery-source")?.includes("function PlotExport("));
  expect(app.texts("id:gallery-file")).toEqual(["cases/plot-export.tsx"]);
  expect(app.count("id:gallery-location")).toBe(0);
  await app.press("role:tab[plot-explorer.tsx]");
  await app.waitFor("id:gallery-location");
  expect(focusedCode(app)).toBe(gauge);
  await app.press("id:gallery-close-code");
  await app.press("id:gallery-code-ComboPlot");
  await app.waitFor("id:gallery-source");
  expect(focusedCode(app)).toContain("<ComboPlot");
  expect(focusedCode(app).includes("<GaugePlot")).toBe(false);
});

test("dynamic desktop cards open the matching renderer in the motion file", async () => {
  const app = await open("../Gallery.tsx", { width: 1200, height: 760 });
  await app.press("id:gallery-category-desktop");
  await app.press("id:gallery-nav-desktopStudio");
  await app.press("id:desktop-tab-2");
  await app.type("id:effect-search", "battery");
  await app.press("id:gallery-code-battery");
  await app.waitFor("id:gallery-source");
  expect(app.accessibility("role:tab[desktop-motion.tsx]")?.selected).toBe(true);
  expect(app.value("id:gallery-source")).toContain("function DesktopMotionTile(");
  expect(focusedCode(app)).toContain("<DesktopGauge");
  await app.press("id:gallery-close-code");
  await app.clear("id:effect-search");
  await app.type("id:effect-search", "like");
  await app.press("id:gallery-code-like");
  await app.waitFor("id:gallery-source");
  expect(focusedCode(app)).toContain("<LikeButton");
  expect(focusedCode(app).includes("<FavoriteButton")).toBe(false);
});

test("Gallery keeps category selection and search usable in a narrow window", async () => {
  const app = await open("../Gallery.tsx", { width: 1200, height: 770 });
  await app.type("id:playground-search", "Dates & time");
  await app.setViewport(680, 720);
  await app.press("id:gallery-open-navigation");
  await app.waitFor("id:gallery-results");
  expect(app.value("id:playground-search")).toBe("Dates & time");
  await app.press("id:gallery-nav-dates");
  await app.waitFor("id:gallery-sidebar", { state: "gone" });
  await app.waitFor("id:date-example");
  await app.press("id:gallery-open-navigation");
  await app.type("id:playground-search", "not-a-result");
  await app.waitFor("没有匹配的菜单或组件");
  await app.press("id:playground-clear");
  await app.type("id:playground-search", "diALog");
  await app.press("id:playground-match-Dialog");
  await app.waitFor("id:demo-open");
  await app.setViewport(1200, 770);
  expect(app.accessibility("id:gallery-nav-dialogDemo")?.selected).toBe(true);
  expect(app.shows("id:demo-open")).toBe(true);
});

test("Gallery filters both result types by package and preserves a cancelled editor search", async () => {
  const app = await open("../Gallery.tsx", { width: 1280, height: 900 });
  await app.press("id:gallery-package");
  await app.press("role:option[maomi-ui-editor]");
  await app.waitFor("id:studio-open");
  expect(app.shows("id:gallery-category-controls")).toBe(false);
  expect(app.shows("id:gallery-nav-editing")).toBe(true);
  await app.type("id:playground-search", "弹窗");
  await app.waitFor("没有匹配的菜单或组件");
  await app.press("id:gallery-package");
  await app.press("role:option[全部包]");
  expect(app.shows("id:gallery-nav-dialogDemo")).toBe(true);
  expect(app.shows("id:playground-match-Dialog")).toBe(true);
  await app.press("id:studio-new");
  await app.type("id:studio-code", "保留内容");
  app.onDialog(() => "取消");
  await app.press("id:playground-match-Dialog");
  expect(app.value("id:studio-code")).toBe("保留内容");
  expect(app.value("id:playground-search")).toBe("弹窗");
  app.onDialog(() => "放弃");
  await app.press("id:gallery-nav-dialogDemo");
  await app.waitFor("id:demo-open");
  expect(app.value("id:playground-search")).toBe("");
});

test("Gallery keeps display settings in the title bar and preserves edits across the narrow popover", async () => {
  const app = await open("../Gallery.tsx", { platform: "windows", width: 1280, height: 810 });
  const settings = ["appearance", "density", "locale", "reduced-motion"];
  for (const name of settings) {
    const id = "id:playground-" + name;
    expect(app.count(id)).toBe(1);
    expect(app.shows("id:main-titlebar >> " + id)).toBe(true);
    expect(app.layout(id)?.clipped).toBe(false);
  }
  await app.type("id:playground-input", "draft");
  await app.press("id:playground-appearance");
  await app.press("深色");
  expect(app.viewStyle("id:app-root")?.backgroundColor).toBe("#16191fff");
  await app.press("id:playground-locale");
  await app.press("English");
  await app.waitFor("Component Playground");

  await app.setViewport(740, 760);
  await app.press("id:gallery-settings");
  await app.press("id:playground-density");
  await app.press("Compact");
  await app.press("id:playground-reduced-motion");
  await app.keyboard.press("escape");
  await app.waitFor("id:playground-settings", { state: "gone" });
  await app.setViewport(1280, 810);
  await app.waitFor("id:playground-settings");
  expect(app.shows("id:playground-density >> text:Compact")).toBe(true);
  expect(app.accessibility("id:playground-reduced-motion")?.checked).toBe("true");
  expect(app.value("id:playground-input")).toBe("draft");
});

for (const reducedMotion of [false, true]) {
  test("Gallery motion switch tracks the app preference with system reduction " + (reducedMotion ? "on" : "off"), async () => {
    const app = await open("../Gallery.tsx", { platform: "macos", width: 1250, height: 850, reducedMotion });
    const toggle = "id:playground-reduced-motion";
    await app.press("id:gallery-category-design");
    await app.press("id:gallery-nav-motion");
    expect(app.shows("id:playground-system-motion")).toBe(reducedMotion);
    expect(app.accessibility(toggle)?.checked).toBe("false");
    await app.press(toggle);
    expect(app.accessibility(toggle)?.checked).toBe("true");
    expect(app.enabled("id:motion-spring")).toBe(false);
    await app.press(toggle);
    expect(app.accessibility(toggle)?.checked).toBe("false");
    expect(app.enabled("id:motion-spring")).toBe(!reducedMotion);
  });
}

test("gallery finds Dialog in Chinese, toggles glass and copies actual packaged TSX", async () => {
  expect(findComponents("弹窗")[0]?.name).toBe("Dialog");
  const app = await open("../Gallery.tsx", { width: 1280, height: 850 });
  await app.type("id:playground-search", "弹窗");
  await app.press("id:playground-match-Dialog");
  await app.press("id:demo-glass");
  await app.press("id:demo-open");
  await app.waitFor("id:demo-dialog-glass");
  await app.keyboard.press("escape");
  await app.press("id:gallery-code");
  await app.waitFor("id:gallery-source");
  await app.press("id:gallery-copy");
  await app.waitUntil(() => !!app.clipboard());
  expect(app.clipboard()?.includes("function DialogGallery()")).toBe(true);
  expect(app.clipboard()?.includes('from "maomi-ui-designs/glass"')).toBe(true);
  await app.press("id:gallery-close-code");
  await app.press("id:gallery-category-design");
  await app.press("id:gallery-nav-glassStudio");
  await app.press("id:gallery-code");
  await app.waitUntil(() => app.shows("id:gallery-source") && app.value("id:gallery-source")?.includes("function GlassStudio()") === true);
  await app.press("id:gallery-close-code");
  await app.press("id:gallery-category-services");
  await app.press("id:gallery-nav-terminalStudio");
  await app.press("id:gallery-code");
  await app.waitUntil(() => app.shows("id:gallery-source") && app.value("id:gallery-source")?.includes("function TerminalStudio(") === true);
  expect(app.shows("id:glass-studio")).toBe(false);
});

test("editor asks before leaving the gallery, resetting or changing groups", async () => {
  const app = await open("../App.tsx", { width: 1280, height: 900 });
  await app.press("id:nav-showcase");
  await app.type("id:playground-search", "RichEditor");
  await app.press("id:playground-match-RichEditor");
  await app.press("id:studio-new");
  await app.type("id:studio-code", "未保存");
  app.onDialog(() => "取消");
  await app.press("id:gallery-reset");
  expect(app.value("id:studio-code")).toBe("未保存");
  await app.press("id:nav-overview");
  expect(app.value("id:studio-code")).toBe("未保存");
  app.onDialog(() => "放弃");
  await app.type("id:playground-search", "Button");
  await app.press("id:playground-match-Button");
  await app.waitFor("id:button-variants");
  await app.press("id:nav-orders");
  await app.waitFor("订单详情");
});
