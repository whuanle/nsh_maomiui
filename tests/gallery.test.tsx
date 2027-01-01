import { expect, open, test } from "nsh/test";
import { findComponents, galleryMenu, showcaseGroups } from "../src/workbench/pages/showcaseCatalog";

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
  await app.type("id:playground-search", "TextField");
  await app.press("id:playground-match-TextField");
  await app.type("id:field-name", "draft");
  await app.press("id:gallery-category-controls");
  expect(app.shows("id:gallery-nav-buttons")).toBe(false);
  await app.press("id:gallery-category-charts");
  expect(app.shows("id:gallery-nav-explorer")).toBe(true);
  expect(app.value("id:field-name")).toBe("draft");
  await app.type("id:playground-search", "图表与监控");
  expect(app.shows("id:gallery-results >> id:gallery-nav-plot")).toBe(true);
  expect(app.shows("id:gallery-nav-buttons")).toBe(false);
  await app.press("id:playground-clear");
  expect(app.shows("id:gallery-nav-explorer")).toBe(true);
  expect(app.accessibility("id:gallery-nav-TextField")?.selected).toBe(true);
  expect(app.count("id:gallery-nav-basics")).toBe(0);
  expect(app.value("id:field-name")).toBe("draft");
  await app.type("id:playground-search", "滑块");
  await app.keyboard.press("enter");
  await app.waitFor("id:gallery-tree >> id:gallery-nav-Slider");
  expect(app.accessibility("id:gallery-nav-Slider")?.selected).toBe(true);
  expect(app.value("id:playground-search")).toBe("");
  await app.press("id:gallery-code-Slider");
  await app.waitFor("id:gallery-source");
  expect(app.count("id:playground-components")).toBe(0);
  expect(app.value("id:gallery-source")!).toContain("<Slider");
  expect(app.value("id:gallery-source")!.includes("<Progress")).toBe(false);
  expect(app.value("id:gallery-source")!.includes("<OtpInput")).toBe(false);
  expect(app.value("id:gallery-source")).toContain("const committed = signal(");
  expect(app.shows("role:tab[Slider.css]")).toBe(true);
});

test("each card has its own code and docs below the example and the reader preserves drafts", async () => {
  const app = await open("../Gallery.tsx", { width: 1200, height: 760 });
  const cards = [["TextField", "field-name"], ["TextFieldValidation", "field-email"]];
  expect(app.count("id:gallery-code")).toBe(0);
  expect(app.count("id:component-showcase >> id:gallery-reset")).toBe(0);
  expect(app.count("id:component-showcase >> id:playground-styles")).toBe(0);
  expect(app.texts("id:app-root").some(text => /\d+\.\d+\.\d+/.test(text))).toBe(false);
  await app.type("id:playground-search", "TextField");
  await app.press("id:playground-match-TextField");
  await app.type("id:field-name", "draft");
  for (const [name, input] of cards) {
    const card = "id:demo-TextField >> ";
    expect(app.count(card + "id:gallery-docs-" + name)).toBe(1);
    await app.press(card + "id:gallery-code-" + name);
    await app.waitFor("id:gallery-source");
    expect(app.count("id:component-showcase >> id:gallery-reader")).toBe(1);
    expect(app.layout("id:gallery-source")!.y > app.layout(card + "id:gallery-code-" + name)!.y).toBe(true);
    expect(app.texts(card + "id:gallery-code-" + name)).toEqual(["收起代码"]);
    expect(app.count("id:gallery-tabs >> role:tab")).toBe(2);
    expect(app.shows("role:tab[TextField.css]")).toBe(true);
    const code = app.value("id:gallery-source")!;
    expect(code).toContain("export function " + name + "Example()");
    expect(code).toContain("<TextField");
    expect(code).toContain(input);
    expect(code.includes("const email = signal")).toBe(name === "TextFieldValidation");
    expect(code.includes("const name = signal")).toBe(name === "TextField");
    for (const [, id] of cards) expect(code.includes(id)).toBe(input === id);
    expect(code.includes("props.footer")).toBe(false);
    await app.press(card + "id:gallery-code-" + name);
    await app.waitFor("id:gallery-reader", { state: "gone" });
    expect(app.value("id:field-name")).toBe("draft");
  }
  await app.press("id:gallery-tools");
  await app.press("id:gallery-reset");
  expect(app.value("id:field-name")).toBe("Maomi UI");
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
  const code = app.value("id:gallery-source")!;
  for (const part of ["const colors", "const variants", "variants.map", "colors.map(row)", "row(last())",
    "button-palette", "changeColor", "selected.set", "onPress"]) expect(code).toContain(part);
  expect(code.includes("button-tailwind")).toBe(false);
  expect(code).toContain("export function ButtonExample(");
  expect(code.includes("FileUploadExample")).toBe(false);
  expect(code.includes("macStyles")).toBe(false);
  expect(code).toContain("style={css.variantRow}");
  expect(code.includes("flexDirection:")).toBe(false);
  await app.press("id:gallery-copy");
  await app.waitUntil(() => app.clipboard() === code);
  await app.press("role:tab[ControlExamples.css]");
  await app.waitUntil(() => !!app.value("id:gallery-source")?.includes(".variant-row"));
  const styles = app.value("id:gallery-source")!;
  expect(styles).toContain("flex-direction: row");
  expect(styles).toContain(".button-variants");
  expect(styles.includes("tailwind-button")).toBe(false);
  expect(styles.includes(".phone")).toBe(false);
  await app.press("id:gallery-copy");
  await app.waitUntil(() => app.clipboard() === styles);
  await app.press("id:gallery-copy-native");
  await app.waitUntil(() => !!app.clipboard()?.includes("export const variantRow"));
  expect(app.clipboard()!.includes("tailwindButton")).toBe(false);
  await app.press("id:gallery-code-Tailwind");
  await app.waitUntil(() => !!app.value("id:gallery-source")?.includes("function TailwindExample"));
  expect(app.count("id:gallery-source")).toBe(1);
  expect(app.value("id:gallery-source")).toContain("css.tailwindButton");
  expect(app.value("id:gallery-source")!).toContain('testID="button-tailwind"');
  expect(app.value("id:gallery-source")!.includes("button-palette")).toBe(false);
  await app.press("role:tab[ControlExamples.css]");
  await app.waitUntil(() => !!app.value("id:gallery-source")?.includes("rounded-full"));
  expect(app.value("id:gallery-source")!.includes(".variant-row")).toBe(false);
});

test("the narrow Gallery keeps example actions beside the menu and preserves the draft", async () => {
  const app = await open("../Gallery.tsx", { width: 650, height: 720 });
  await app.press("id:gallery-open-navigation");
  await app.type("id:playground-search", "TextField");
  await app.press("id:playground-match-TextField");
  await app.type("id:field-name", "draft");
  expect(app.count("id:gallery-docs-TextField")).toBe(1);
  await app.press("id:gallery-tools");
  await app.press("id:playground-styles");
  await app.waitFor("id:style-lab");
  expect(app.value("id:field-name")).toBe("draft");
});

test("nested chart examples load their own source file and preserve the selected tab", async () => {
  const app = await open("../Gallery.tsx", { width: 1200, height: 760 });
  await app.press("id:gallery-category-charts");
  await app.press("id:gallery-nav-plotStudio");
  await app.press("id:plot-tab-explore");
  await app.press("id:gallery-code-GaugePlot");
  await app.waitFor("id:gallery-source");
  const gauge = app.value("id:gallery-source")!;
  expect(gauge).toContain("<GaugePlot ");
  expect(gauge).toContain("const ratio =");
  expect(gauge.includes("ComboPlot")).toBe(false);
  expect(gauge.includes("function PlotExplorer(")).toBe(false);
  expect(app.count("id:gallery-tabs >> role:tab")).toBe(2);
  await app.press("id:gallery-code-GaugePlot");
  await app.press("id:gallery-code-DataTable");
  await app.waitFor("id:gallery-source");
  const table = app.value("id:gallery-source")!;
  expect(table).toContain("<DataTable");
  expect(table).toContain("<PlotExport");
  expect(table.includes("GaugePlot")).toBe(false);
  expect(app.count("id:gallery-tabs >> role:tab")).toBe(4);
  expect(app.shows("role:tab[plot-explorer.css]")).toBe(true);
  expect(app.shows("role:tab[plot-export.css]")).toBe(true);
  expect(app.accessibility("role:tab[plot-explorer.tsx]")?.selected).toBe(true);
  await app.press("role:tab[plot-export.tsx]");
  await app.waitUntil(() => !!app.value("id:gallery-source")?.includes("function PlotExport("));
  expect(app.texts("id:gallery-file")).toEqual(["plot-export.tsx"]);
  await app.press("role:tab[plot-explorer.tsx]");
  await app.waitUntil(() => app.value("id:gallery-source") === table);
  await app.press("id:gallery-code-DataTable");
  await app.press("id:gallery-code-ComboPlot");
  await app.waitFor("id:gallery-source");
  expect(app.value("id:gallery-source")!).toContain("<ComboPlot");
  expect(app.value("id:gallery-source")!.includes("<GaugePlot")).toBe(false);
});

test("a shared dependency tab only includes the functions used by this example", async () => {
  const app = await open("../Gallery.tsx", { width: 1200, height: 760 });
  await app.press("id:gallery-category-desktop");
  await app.press("id:gallery-nav-desktopStudio");
  await app.press("id:gallery-code-Transfers");
  await app.waitFor("id:gallery-source");
  expect(app.value("id:gallery-source")).toContain("function Transfers(");
  expect(app.value("id:gallery-source")!.includes("function Connections(")).toBe(false);
  await app.press("role:tab[desktop-tools.tsx]");
  await app.waitUntil(() => !!app.value("id:gallery-source")?.includes("function panel("));
  const helpers = app.value("id:gallery-source")!;
  expect(helpers).toContain("export const row");
  expect(helpers.includes("DeviceSetup")).toBe(false);
  expect(helpers.includes("PassphraseDemo")).toBe(false);
});

test("dynamic desktop cards open the matching renderer in the motion file", async () => {
  const app = await open("../Gallery.tsx", { width: 1200, height: 760 });
  await app.press("id:gallery-category-desktop");
  await app.press("id:gallery-nav-desktopStudio");
  await app.press("id:desktop-tab-2");
  await app.type("id:effect-search", "battery");
  await app.press("id:gallery-code-battery");
  await app.waitFor("id:gallery-source");
  expect(app.value("id:gallery-source")).toContain("function BatteryExample(");
  expect(app.value("id:gallery-source")?.includes("DesktopMotionTile")).toBe(false);
  expect(app.value("id:gallery-source")!).toContain("<DesktopGauge");
  await app.press("id:gallery-code-battery");
  await app.clear("id:effect-search");
  await app.type("id:effect-search", "like");
  await app.press("id:gallery-code-like");
  await app.waitFor("id:gallery-source");
  expect(app.value("id:gallery-source")!).toContain("<LikeButton");
  expect(app.value("id:gallery-source")!.includes("<FavoriteButton")).toBe(false);
});

test("Gallery keeps category selection and search usable in a narrow window", async () => {
  const app = await open("../Gallery.tsx", { width: 1200, height: 770 });
  await app.type("id:playground-search", "Dates & time");
  await app.setViewport(680, 720);
  await app.press("id:gallery-open-navigation");
  await app.waitFor("id:gallery-results");
  expect(app.value("id:playground-search")).toBe("Dates & time");
  await app.press("id:gallery-nav-DatePicker");
  await app.waitFor("id:gallery-sidebar", { state: "gone" });
  await app.waitFor("id:demo-DatePicker");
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
  expect(app.count("id:gallery-results >> id:gallery-nav-dialogDemo")).toBe(0);
  expect(app.shows("id:playground-match-Dialog")).toBe(true);
  await app.press("id:studio-new");
  await app.type("id:studio-code", "保留内容");
  app.onDialog(() => "取消");
  await app.press("id:playground-match-Dialog");
  expect(app.value("id:studio-code")).toBe("保留内容");
  expect(app.value("id:playground-search")).toBe("弹窗");
  app.onDialog(() => "放弃");
  await app.press("id:playground-match-Dialog");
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
  await app.type("id:playground-search", "TextField");
  await app.press("id:playground-match-TextField");
  await app.type("id:field-name", "draft");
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
  expect(app.value("id:field-name")).toBe("draft");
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
  await app.press("id:gallery-code");
  await app.press("id:gallery-category-design");
  await app.press("id:gallery-nav-glassStudio");
  await app.press("id:gallery-code");
  await app.waitUntil(() => app.shows("id:gallery-source") && app.value("id:gallery-source")?.includes("function GlassStudio()") === true);
  await app.press("id:gallery-code");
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
