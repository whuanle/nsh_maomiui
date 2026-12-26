import { expect, open, test, type App } from "nsh/test";
import * as framework from "../src/framework";
import * as editor from "../src/extensions/editor";
import * as textView from "../src/extensions/text-view";
import { Canvas, CustomWindow, PlatformGate, WindowAdapter, WindowTitleBar } from "../src/framework/platform";
import { Bar, Plot, PlotAxis } from "../src/extensions/plot";
import { ColorPicker, ColorSwatch } from "../src/framework/experimental";
import { findComponents, showcaseGroups, showcaseIndex } from "../src/pages/showcaseCatalog";

async function playground() {
  const app = await open("../App.tsx", { platform: "windows", width: 1280, height: 800 });
  await app.press("id:nav-showcase");
  return app;
}

async function find(app: App, name: string) {
  await app.type("id:playground-search", name.toLowerCase());
  await app.press("id:playground-match-" + name);
  expect(app.value("id:playground-search")).toBe("");
}

async function select(app: App, id: string, label: string) {
  await app.press("id:playground-" + id);
  await app.press("role:option[" + label + "]");
}

test("each public component and editing adapter resolves to one group by name", () => {
  const names = showcaseIndex.map(entry => entry.name);
  expect(new Set(names).size).toBe(names.length);
  expect(new Set(showcaseGroups.map(group => group.id)).size).toBe(showcaseGroups.length);
  const exports = {
    ...framework, ...editor, ...textView, Canvas, PlatformGate, WindowAdapter, CustomWindow, WindowTitleBar, Bar, Plot, PlotAxis, ColorPicker, ColorSwatch,
  };
  const components = Object.keys(exports).filter(name =>
    /^[A-Z]/.test(name) && !name.endsWith("Context") && typeof exports[name as keyof typeof exports] === "function");
  expect(components.length).toBeGreaterThan(73);
  expect(components.length).toBe(names.length);
  for (const name of components) {
    expect(findComponents("  " + name.toUpperCase() + "  ")[0]?.name).toBe(name);
  }
});

test("each family mounts on demand and the previous example leaves the tree", async () => {
  const app = await playground();
  const cases = [
    ["Combobox", "delivery-form"], ["ToggleGroup", "input-example"], ["Calendar", "date-example"],
    ["Accordion", "result-tabs"], ["Link", "interaction-example"], ["Command", "command-example"],
    ["BottomNavigation", "preview-bottom"],
    ["Menu", "overlay-window-case"], ["Image", "media-example"], ["Tree", "framework-split"],
    ["Inspector", "playground-open-orders"], ["ThemeProvider", "environment-example"], ["Editor", "editing-example"],
    ["Plot", "plot-example"], ["Canvas", "platform-example"], ["ColorPicker", "experimental-example"],
    ["View", "playground-controls"],
  ];
  expect(cases.length).toBe(showcaseGroups.length);
  let previous = "id:playground-controls";
  for (const [name, id] of cases) {
    expect(app.shows("id:" + id)).toBe(false);
    await find(app, name);
    await app.waitFor("id:" + id);
    expect(app.shows(previous)).toBe(false);
    previous = "id:" + id;
  }
});

test("bottom navigation previews retain selection and clear the unread count", async () => {
  const app = await playground();
  await find(app, "BottomNavigation");
  await app.press("id:preview-inbox");
  expect(app.accessibility("id:preview-inbox")?.selected).toBe(true);
  expect(app.shows("id:preview-bottom >> text:3")).toBe(true);
  await app.press("id:preview-android");
  await app.press("id:preview-read");
  expect(app.shows("id:preview-bottom >> text:3")).toBe(false);
  await app.press("id:preview-standard");
  expect(app.accessibility("id:preview-inbox")?.selected).toBe(true);
});

test("search handles misses and Enter, and environment changes keep the active editor and draft", async () => {
  const app = await playground();
  expect(app.accessibility("role:radio[邮件通知]")?.checked).toBe("true");
  await app.press("id:playground-radio-sms");
  expect(app.accessibility("role:radio[短信通知]")?.checked).toBe("true");
  expect(app.accessibility("id:playground-radio-email")?.checked).toBe("false");
  await app.type("id:playground-input", "original");
  await app.type("id:playground-search", "not-a-component");
  await app.waitFor("没有匹配的组件");
  await app.press("id:playground-clear");
  await app.type("id:playground-search", "diff");
  await app.keyboard.press("enter");
  await app.waitFor("id:adapter-editor");
  await app.type("id:adapter-editor", "retained");
  await select(app, "appearance", "深色");
  await select(app, "density", "紧凑");
  await select(app, "locale", "English");
  expect(app.value("id:adapter-editor")).toBe("retained");
  await app.waitFor("Draft length 8 · Original");
  await select(app, "group", "Basics & states");
  expect(app.value("id:playground-input")).toBe("original");
  expect(app.accessibility("role:radio[SMS alerts]")?.checked).toBe("true");
  await app.press("id:playground-radio-email");
  expect(app.accessibility("role:radio[Email alerts]")?.checked).toBe("true");
  expect(app.accessibility("id:playground-radio-sms")?.checked).toBe("false");
  await select(app, "group", "Input & progress");
  await app.type("id:note", "another draft");
  await select(app, "density", "Comfortable");
  await select(app, "locale", "中文");
  expect(app.value("id:note")).toBe("another draft");
});

test("form submissions, result tabs, toolbar and accordion use live controls", async () => {
  const app = await playground();
  await select(app, "group", "表单与选择");
  await app.press("快递");
  await app.press("id:delivery-submit");
  await app.waitFor("提交结果 · ship · Shanghai · 1");
  await find(app, "Skeleton");
  await app.press("加载预览");
  expect(app.shows("id:result-loading")).toBe(true);
  await app.press("空结果");
  expect(app.shows("id:result-empty")).toBe(true);
  await app.press("全部展开");
  await app.waitFor("请求处理期间显示占位行。");
  await app.press("全部收起");
  await app.waitFor("请求处理期间显示占位行。", { state: "gone" });
});

test("embedded cases respond to commands and the order example opens the workbench", async () => {
  const app = await playground();
  await find(app, "Tree");
  await app.press("id:three-columns");
  await app.waitFor("id:order-middle");
  await find(app, "Toast");
  await app.press("id:overlay-toast");
  await app.waitFor("案例已保存");
  await app.press("撤销");
  await app.waitFor("undo × 1");
  await find(app, "Plot");
  await app.press("id:plot-empty");
  expect(app.accessibility("id:adapter-plot")?.name).toBe("暂无图表数据");
  await find(app, "ColorPicker");
  await app.press("id:swatch-be123c");
  await app.waitFor("标记色 · #be123c");
  await find(app, "FilterBar");
  await app.press("id:playground-open-orders");
  await app.waitFor("id:orders-data-table");
  await app.waitFor("id:orders-search");
});

test("switching locale translates command matches, menus and data without losing the query or tree selection", async () => {
  const app = await playground();
  await find(app, "Command");
  await app.type("label:搜索命令", "save");
  await app.waitFor("role:option[保存副本]");
  await select(app, "locale", "English");
  await app.waitFor("role:option[Save a copy]");
  expect(app.value("label:Search commands")).toBe("save");
  expect(app.count("role:option")).toBe(1);
  await find(app, "ContextMenu");
  await app.waitFor("No close event");
  await app.press("id:overlay-menu");
  await app.waitFor("Edit order");
  await app.keyboard.press("escape");
  await app.waitFor("Edit order", { state: "gone" });
  await select(app, "locale", "中文");
  await app.press("id:overlay-menu");
  await app.press("编辑订单");
  await app.waitFor("edit × 1");
  await find(app, "Tree");
  await app.press("role:treeitem[概览]");
  expect(app.layout("id:playground-locale")?.clipped).toBe(false);
  await select(app, "locale", "English");
  await app.waitFor("role:treeitem[Overview]");
  expect(app.accessibility("role:treeitem[Overview]")?.selected).toBe(true);
  await app.waitFor("role:cell[Processing]");
});
