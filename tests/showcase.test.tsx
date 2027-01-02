import { expect, open, test, type App } from "nsh/test";
import { componentPages, findComponents, showcaseGroups, showcaseIndex, workbenchGroups } from "../src/workbench/pages/showcaseCatalog";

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
  if (id === "group") await app.type("id:gallery-filter", label);
  await app.press("role:option[" + label + "]");
}

test("each public component and editing adapter resolves to one group by name", () => {
  const names = showcaseIndex.map(entry => entry.name);
  expect(new Set(names).size).toBe(names.length);
  expect(new Set(showcaseGroups.map(group => group.id)).size).toBe(showcaseGroups.length);
  expect(findComponents("上传")[0]?.name).toBe("FileUpload");
  expect(findComponents("系统弹窗")[0]?.name).toBe("systemDialog");
  expect(findComponents("AlertDialog")[0]?.group.id).toBe("SystemDialog");
  expect(findComponents("图片")[0]?.name).toBe("Image");
  expect(findComponents("图片压缩")[0]?.name).toBe("FileUpload");
  expect(findComponents("compressImage")[0]?.name).toBe("FileUpload");
  expect(findComponents("矢量图")[0]?.name).toBe("Svg");
  expect(findComponents("视频")[0]?.name).toBe("Video");
  for (const name of names) {
    expect(findComponents("  " + name.toUpperCase() + "  ")[0]?.name).toBe(name);
  }
});

test("each family mounts on demand and the previous example leaves the tree", async () => {
  const app = await playground();
  const cases = [
    ["TransferItem", "desktop-studio"],
    ["QuantityStepper", "desktop-preview-QuantityStepper"],
    ["ChatPanel", "chat-send"],
    ["lab", "experimental-gallery"],
    ["native", "native-gallery"],
    ["floating", "floating-agent"],
    ["Shader", "shader-gallery"],
    ["marks", "plot-marks"], ["explorer", "plot-explorer"],
    ["WebView", "web-address"], ["BrowserTabs", "gallery-browser"],
    ["ThemeStudio", "theme-studio"],
    ["Dialog", "dialog-gallery"], ["RichEditor", "studio-open"], ["plotStudio", "plot-studio"], ["Terminal", "terminal-studio"],
    ["LikeButton", "widgets-example"], ["ToolLauncher", "kits-example"],
    ["GlassDock", "glass-example"], ["GlassFan", "glass-studio"],
    ["adaptive", "adaptive-example"], ["DataGrid", "grid-example"], ["actions", "actions-example"],
    ["touch", "touch-example"], ["tasks", "tasks-example"],
    ["Button", "button-variants"],
    ["form", "delivery-form"], ["FileUpload", "file-example"], ["input", "input-example"], ["dates", "date-example"],
    ["navigation", "result-tabs"], ["interaction", "interaction-example"], ["Command", "command-example"],
    ["BottomNavigation", "preview-bottom"], ["RouterView", "router-example"], ["MotionView", "motion-example"],
    ["overlays", "overlay-window-case"], ["media", "media-example"], ["Svg", "svg-example"],
    ["Video", "media-studio"], ["layout", "framework-split"],
    ["orders", "playground-open-orders"], ["environment", "environment-example"], ["Editor", "editing-example"],
    ["plot", "plot-example"], ["platform", "platform-example"], ["experimental", "experimental-example"],
    ["basics", "playground-controls"],
  ];
  // Individual component pages are mounted through the real Gallery menu in gallery-pages.test.
  expect(cases.length + componentPages.length).toBe(workbenchGroups.length);
  let previous = "id:playground-controls";
  for (const [name, id] of cases) {
    expect(app.shows("id:" + id)).toBe(false);
    const scenario = workbenchGroups.find(item => item.id === name);
    if (scenario) await select(app, "group", scenario.title[0]);
    else await find(app, name);
    await app.waitFor("id:" + id);
    const demos = app.count("role:button[查看代码]");
    expect(demos > 0).toBe(true);
    expect(app.count("role:button[打开文档]")).toBe(demos);
    expect(app.shows(previous)).toBe(false);
    previous = "id:" + id;
  }
}, 120000);

test("button examples show the pressed combination and switch the last color", async () => {
  const app = await playground();
  await find(app, "Button");
  expect(app.count("id:button-code")).toBe(0);
  await app.press("id:button-tailwind");
  expect(app.texts("id:button-selection")).toEqual(["Tailwind CSS"]);
  await app.press("id:button-purple-dashed");
  await app.waitFor("purple · dashed");
  await app.press("id:button-palette");
  await app.press("role:option[green]");
  expect(app.shows("id:button-cyan-link")).toBe(false);
  await app.press("id:button-green-link");
  await app.press("id:gallery-code-Button");
  await app.waitFor("id:gallery-source");
  expect(app.texts("id:button-selection")).toEqual(["green · link"]);
  expect(app.value("id:gallery-source")).toContain("function ButtonExample(");
  expect(app.value("id:gallery-source")).toContain("variants.map(");
  expect(app.count("id:component-showcase >> id:gallery-source")).toBe(1);
  expect(app.value("id:gallery-source")?.includes("FileUploadExample")).toBe(false);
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
  await app.type("id:delivery-count", "");
  await app.keyboard.press("backspace");
  await app.type("id:delivery-count", "0");
  await app.press("id:delivery-submit");
  expect(app.shows("数量应为 1 到 99 的整数")).toBe(true);
  expect(app.shows("提交结果 · ship · Shanghai · 1")).toBe(true);
  await app.type("id:delivery-count", "");
  await app.keyboard.press("backspace");
  await app.type("id:delivery-count", "21");
  await app.press("id:delivery-submit");
  expect(app.shows("超过 20 件可能分批配送")).toBe(true);
  expect(app.shows("提交结果 · ship · Shanghai · 21")).toBe(true);
  await app.press("id:delivery-reset");
  expect(app.value("id:delivery-count")).toBe("1");
  expect(app.shows("超过 20 件可能分批配送")).toBe(false);
  await select(app, "group", "导航与反馈");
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
  await select(app, "group", "树与分栏");
  await app.press("id:three-columns");
  await app.waitFor("id:order-middle");
  await select(app, "group", "浮层与窗口");
  await app.press("id:overlay-toast");
  await app.waitFor("案例已保存");
  await app.press("撤销");
  await app.waitFor("undo × 1");
  await select(app, "group", "数据绘图");
  await app.press("id:plot-empty");
  expect(app.accessibility("id:adapter-plot")?.name).toBe("暂无图表数据");
  await select(app, "group", "实验 · 选色");
  await app.press("id:swatch-be123c");
  await app.waitFor("标记色 · #be123c");
  await select(app, "group", "订单工作台");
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
  await select(app, "group", "Overlays & windows");
  await app.waitFor("No close event");
  await app.press("id:overlay-menu");
  await app.waitFor("Edit order");
  await app.keyboard.press("escape");
  await app.waitFor("Edit order", { state: "gone" });
  await select(app, "locale", "中文");
  await app.press("id:overlay-menu");
  await app.press("编辑订单");
  await app.waitFor("edit × 1");
  await select(app, "group", "树与分栏");
  await app.press("role:treeitem[概览]");
  expect(app.layout("id:playground-locale")?.clipped).toBe(false);
  await select(app, "locale", "English");
  await app.waitFor("role:treeitem[Overview]");
  expect(app.accessibility("role:treeitem[Overview]")?.selected).toBe(true);
  await app.waitFor("role:cell[Processing]");
});
