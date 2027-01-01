import { expect, open, test, type App } from "nsh/test";
import { basicPages, findComponents, galleryMenu } from "../src/workbench/pages/showcaseCatalog";
import { galleryDocUrl } from "../src/workbench/pages/galleryDocs";

async function gallery() {
  return open("../Gallery.tsx", { platform: "windows", width: 1240, height: 820 });
}

async function search(app: App, query: string, name: string) {
  await app.type("id:playground-search", query);
  await app.waitFor("id:playground-match-" + name);
  expect(app.count("id:gallery-results >> id:gallery-nav-" + name)).toBe(0);
  await app.press("id:playground-match-" + name);
  await app.waitFor("id:demo-" + name);
  expect(app.accessibility("id:gallery-nav-" + name)?.selected).toBe(true);
}

test("each basic component owns a menu destination, localized search and its own guide", () => {
  for (const [name, label, category] of basicPages) {
    const parent = galleryMenu.find(item => item.id === category)!;
    expect(parent.groups.filter(group => group.id === name).length).toBe(1);
    expect(findComponents(name)[0]?.group.id).toBe(name);
    expect(findComponents(label)[0]?.group.id).toBe(name);
    const guide = name === "CoreMotionView" ? "MotionView" : name === "SystemDialog" ? "platform-services" : name;
    for (const locale of ["zh", "en"]) {
      expect(galleryDocUrl(name, name, locale)).toBe("https://docs.whuanle.cn/" + locale + "/nsh__maomiui/" + guide);
    }
  }
});

test("the selected icon demo shows just its own TSX and CSS, retaining the angle", async () => {
  const app = await gallery();
  await search(app, "图标", "Icon");
  await app.press("id:icon-rotate");
  expect(app.texts("id:icon-angle")).toEqual(["90°"]);
  await app.press("id:gallery-code-IconRotation");
  await app.waitFor("id:gallery-source");
  expect(app.count("id:gallery-tabs >> role:tab")).toBe(2);
  const code = app.value("id:gallery-source")!;
  expect(code).toContain("icon-rotate");
  expect(code).toContain("angle.set");
  expect(code.includes("css.sample")).toBe(false);
  expect(code.includes("ExampleCard")).toBe(false);
  await app.press("role:tab[Icon.css]");
  await app.waitUntil(() => !!app.value("id:gallery-source")?.includes(".icon {"));
  expect(app.value("id:gallery-source")!.includes(".sample")).toBe(false);
  await app.press("id:gallery-code-IconRotation");
  expect(app.texts("id:icon-angle")).toEqual(["90°"]);
  await app.press("id:gallery-nav-ToggleGroup");
  await app.press("id:weekday-Tue");
  expect(app.texts("id:weekday-count")).toEqual(["每周提醒天数 · 3"]);
});

test("layout examples change direction, spacing, split selection and panel width", async () => {
  const app = await gallery();
  await app.press("id:gallery-category-flow");
  await app.press("id:gallery-nav-View");
  expect(app.layout("id:view-B")!.x).toBeGreaterThan(app.layout("id:view-A")!.x);
  await app.press("id:view-direction");
  await app.waitUntil(() => app.layout("id:view-B")!.y > app.layout("id:view-A")!.y);
  await app.press("id:gallery-nav-Spacer");
  const end = app.layout("id:spacer-end")!.x;
  await app.press("id:spacer-mode");
  await app.waitUntil(() => app.layout("id:spacer-end")!.x < end);
  await app.press("id:gallery-nav-SplitView");
  await app.press("id:split-note-1");
  expect(app.texts("id:split-heading")).toEqual(["周末计划"]);
  await app.press("id:split-visibility");
  await app.waitFor("显示列表");
  await app.press("id:gallery-nav-ResizablePanel");
  const width = app.layout("id:panel-main")!.width;
  await app.press("id:panel-fold");
  await app.waitUntil(() => app.layout("id:panel-main")!.width > width);
  await app.press("id:panel-size-220");
  await app.waitUntil(() => app.layout("id:panel-sized")!.width === 220);
  expect(app.texts("id:panel-readout")).toEqual(["220 px"]);
});

test("the scroll example moves the inner list and returns to its start", async () => {
  const app = await gallery();
  await search(app, "滚动容器", "Scroll");
  await app.press("id:scroll-middle");
  await app.waitFor("Y · 400");
  await app.press("id:scroll-top");
  await app.waitFor("Y · 0");
});

test("a narrow split opens the chosen note and offers one pane at a time", async () => {
  const app = await gallery();
  await search(app, "分栏", "SplitView");
  await app.setViewport(560, 780);
  await app.waitFor("role:button[列表]");
  await app.press("id:split-note-1");
  await app.waitFor("显示列表");
  expect(app.texts("id:split-heading")).toEqual(["周末计划"]);
  await app.press("id:split-visibility");
  await app.waitFor("id:split-note-0");
  await app.press("id:columns-1");
  await app.waitFor("文件列表");
});

test("input and feedback pages respond independently to input, clear, selection and counts", async () => {
  const app = await gallery();
  await app.type("id:playground-search", "input");
  await app.waitFor("id:playground-match-NumberInput");
  expect(app.count("id:gallery-results >> id:gallery-nav-NumberInput")).toBe(0);
  await app.press("id:playground-clear");
  await search(app, "多选框", "Checkbox");
  expect(app.texts("id:check-total").join("")).toBe("1 / 2");
  await app.press("id:check-all");
  expect(app.texts("id:check-total").join("")).toBe("2 / 2");
  await app.press("id:check-push");
  expect(app.texts("id:check-total").join("")).toBe("1 / 2");
  await app.press("id:gallery-nav-SearchBox");
  await app.type("id:live-filter", "text");
  await app.waitFor("Text · TextField");
  await app.press("id:live-filter-clear");
  expect(app.value("id:live-filter")).toBe("");
  await app.press("id:gallery-nav-Radio");
  await app.press("id:radio-jpg");
  expect(app.texts("id:radio-filename").join("")).toBe("cover.jpg");
  await search(app, "徽标", "Badge");
  await app.press("id:badge-add");
  await app.press("id:badge-add");
  await app.waitFor("9+");
  await app.press("id:gallery-nav-EmptyState");
  await app.press("新建项目");
  await app.waitFor("id:new-project");
  await app.press("清空列表");
  await app.waitFor("id:empty-projects");
});

test("a standalone form submits locally and tabs preserve a draft", async () => {
  const app = await gallery();
  await search(app, "表单", "Form");
  await app.press("id:signup-submit");
  await app.waitFor("请输入姓名");
  await app.type("id:signup-name", "Lin");
  await app.press("id:signup-submit");
  await app.waitFor("Lin · 已订阅");
  await search(app, "选项卡", "Tabs");
  await app.clear("id:tab-draft");
  await app.type("id:tab-draft", "Note 12");
  await app.press("role:tab[预览]");
  await app.waitFor("id:tab-preview");
  expect(app.texts("id:tab-preview")).toEqual(["Note 12"]);
  await app.press("role:tab[编辑]");
  expect(app.value("id:tab-draft")).toBe("Note 12");
});

test("scoped providers support undo, retry and local locale changes", async () => {
  const app = await gallery();
  await search(app, "UndoProvider", "UndoProvider");
  await app.press("id:history-add");
  await app.waitUntil(() => app.texts("id:history-count")[0] === "1");
  await app.press("id:history-undo");
  await app.waitUntil(() => app.texts("id:history-count")[0] === "0");
  await app.press("id:history-redo");
  await app.waitUntil(() => app.texts("id:history-count")[0] === "1");
  await app.press("id:gallery-nav-ErrorBoundary");
  await app.press("id:boundary-fail");
  await app.waitFor("id:boundary-retry");
  await app.press("id:boundary-retry");
  await app.waitFor("id:boundary-fail");
  await search(app, "国际化提供器", "I18nProvider");
  await app.press("仅在下方使用英文");
  await app.waitUntil(() => app.texts("id:local-locale").join("").includes("en-US"));
  expect(app.texts("id:gallery-heading")[0]).toContain("国际化提供器");
});

test("carousel controls and swatches update their own examples", async () => {
  const app = await gallery();
  await search(app, "Carousel", "Carousel");
  await app.press("id:advance-slide");
  await app.waitFor("2 / 3");
  await app.press("id:gallery-nav-CarouselPaginationItem");
  await app.press("id:page-2");
  await app.waitFor("3 / 3");
  await search(app, "色块", "ColorSwatch");
  await app.press("id:swatch-2");
  await app.waitUntil(() => app.texts("id:selected-color").join("").toLowerCase().includes("#bf5035"));
});
