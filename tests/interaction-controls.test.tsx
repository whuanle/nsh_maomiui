import { expect, open, test } from "nsh/test";

const desktop = { platform: "windows", width: 1120, height: 800 } as const;
const entry = "../cases/controls-interaction-case.tsx";
const search = "label:搜索命令";

test("Link activates in-app and Collapsible reports expanded, including rejected keyboard toggles", async () => {
  const app = await open(entry, desktop);
  expect(app.enabled("role:link[历史版本]")).toBe(false);
  await app.keyboard.press("tab");
  await app.keyboard.press("enter");
  expect(app.shows("路径 · /guide")).toBe(true);
  await app.keyboard.press("tab");
  await app.keyboard.press("space");
  expect(app.accessibility("id:details")?.expanded).toBe(true);
  expect(app.shows("role:region[交付详情]")).toBe(true);
  await app.keyboard.press("enter");
  expect(app.shows("负责人已确认交付时间")).toBe(false);
  await app.press("id:interaction-reject");
  await app.press("id:details");
  expect(app.shows("展开请求 · details true")).toBe(true);
  expect(app.accessibility("id:details")?.expanded).toBe(false);
});

test("HoverCard cancels pending hover on leave or unmount and Escape dismisses a preview", async () => {
  const app = await open(entry, desktop);
  await app.hover("id:preview");
  await app.hover("id:anchor");
  await app.wait(400);
  expect(app.shows("展开请求 · —")).toBe(true);
  await app.hover("id:preview");
  await app.waitFor("预览内容");
  await app.keyboard.press("escape");
  await app.waitFor("预览内容", { state: "gone" });
  expect(app.shows("展开请求 · cancel false")).toBe(true);
  await app.hover("id:anchor");
  await app.hover("id:preview");
  await app.press("id:preview-mount");
  await app.wait(400);
  expect(app.shows("预览内容")).toBe(false);
  expect(app.shows("展开请求 · cancel false")).toBe(true);
});

test("HoverCard respects a parent veto and waits for the pointer to leave both surfaces", async () => {
  const app = await open(entry, desktop);
  await app.press("id:interaction-reject");
  await app.hover("id:preview");
  await app.waitFor("展开请求 · hover true");
  expect(app.shows("预览内容")).toBe(false);
  await app.hover("id:anchor");
  await app.press("id:interaction-reject");
  await app.hover("id:preview");
  await app.waitFor("预览内容");
  await app.hover("预览内容");
  await app.wait(220);
  expect(app.shows("预览内容")).toBe(true);
  await app.hover("id:anchor");
  await app.waitFor("预览内容", { state: "gone" });
  expect(app.shows("展开请求 · hover false")).toBe(true);
});

test("HoverCard lets the trigger open by keyboard and Escape close without moving focus", async () => {
  const app = await open(entry, desktop);
  for (let i = 0; i < 3; i++) await app.keyboard.press("tab");
  await app.wait(400);
  expect(app.shows("预览内容")).toBe(false);
  await app.keyboard.press("enter");
  await app.waitFor("预览内容");
  await app.keyboard.press("escape");
  await app.waitFor("预览内容", { state: "gone" });
  await app.keyboard.press("space");
  await app.waitFor("预览内容");
});

test("Overlay anchors outside the parent, dismisses on outside press and respects an Escape veto", async () => {
  const app = await open(entry, desktop);
  await app.press("id:anchor");
  await app.waitFor("按 Esc 关闭");
  const anchor = app.layout("id:anchor")!;
  expect(app.layout("id:overlay")!.y).toBeGreaterThan(anchor.y + anchor.height);
  await app.press("id:guide");
  await app.waitFor("按 Esc 关闭", { state: "gone" });
  expect(app.shows("展开请求 · pressOutside false")).toBe(true);
  await app.press("id:interaction-reject");
  await app.press("id:anchor");
  await app.keyboard.press("escape");
  expect(app.shows("展开请求 · cancel false")).toBe(true);
  expect(app.shows("按 Esc 关闭")).toBe(true);
  await app.press("id:interaction-reject");
  await app.keyboard.press("escape");
  await app.waitFor("按 Esc 关闭", { state: "gone" });
});

test("Command moves the native highlight across disabled rows, wraps, selects, filters and cancels", async () => {
  const app = await open(entry, desktop);
  expect(app.count("role:listbox[命令列表] >> role:option")).toBe(4);
  expect(app.enabled("role:option[删除文档]")).toBe(false);
  await app.type(search, "");
  await app.keyboard.press("down");
  expect(app.shows("高亮 · save  选择 · —")).toBe(true);
  await app.keyboard.press("up");
  await app.keyboard.press("up");
  await app.keyboard.press("enter");
  expect(app.shows("高亮 · print  选择 · print")).toBe(true);
  await app.type(search, "save");
  await app.waitUntil(() => app.count("role:option") === 1);
  await app.keyboard.press("enter");
  expect(app.shows("高亮 · save  选择 · save")).toBe(true);
  await app.keyboard.press("escape");
  await app.waitUntil(() => app.count("role:option") === 4);
  await app.keyboard.press("escape");
  expect(app.shows("高亮 · create  选择 · cancel")).toBe(true);
});

test("Command clears highlight with no results, then shows busy and resets explicitly", async () => {
  const app = await open(entry, desktop);
  await app.type(search, "zzz");
  await app.waitFor("没有匹配的命令");
  expect(app.shows("高亮 · —  选择 · —")).toBe(true);
  await app.press("id:command-load");
  expect(app.accessibility("role:listbox[命令列表]")?.busy).toBe(true);
  expect(app.shows("没有匹配的命令")).toBe(false);
  expect(app.shows("加载中…")).toBe(true);
  await app.press("id:command-reset");
  expect(app.value(search)).toBe("");
  expect(app.count("role:option")).toBe(4);
});

test("Command restores a rejected edit and native highlight before Enter", async () => {
  const app = await open(entry, desktop);
  await app.type(search, "");
  await app.keyboard.press("down");
  expect(app.shows("高亮 · save  选择 · —")).toBe(true);
  await app.press("id:command-reject");
  await app.type(search, "x");
  expect(app.shows("搜索请求 · x")).toBe(true);
  expect(app.value(search)).toBe("");
  await app.keyboard.press("down");
  expect(app.shows("命令请求 · print")).toBe(true);
  await app.keyboard.press("enter");
  expect(app.shows("高亮 · save  选择 · save")).toBe(true);
});

test("Command leaves disabled matches unselected and accepts a pointer selection after clearing", async () => {
  const app = await open(entry, desktop);
  await app.type(search, "delete");
  await app.waitUntil(() => app.count("role:option") === 1);
  await app.keyboard.press("enter");
  expect(app.shows("高亮 · —  选择 · —")).toBe(true);
  await app.keyboard.press("escape");
  await app.hover("role:option[打印]");
  await app.press("role:option[打印]");
  expect(app.shows("高亮 · print  选择 · print")).toBe(true);
});

test("AvatarGroup overflow counts and labels update with visible members", async () => {
  const app = await open(entry, desktop);
  expect(app.count("role:group[团队成员] >> role:image")).toBe(2);
  expect(app.shows("label:另有 2 人")).toBe(true);
  expect(app.shows("label:Sam Moon")).toBe(false);
  await app.press("id:members");
  expect(app.count("role:group[团队成员] >> role:image")).toBe(4);
  expect(app.count("role:image[Sam Moon]")).toBe(1);
  expect(app.shows("label:另有 2 人")).toBe(false);
  await app.press("id:members");
  expect(app.shows("+2")).toBe(true);
});

test("Image handles a corrupt local source, empty source, and a replacement", async () => {
  const app = await open(entry, desktop);
  // Headless never decodes resources. Real hosts decode the corrupt bytes.
  let headless = false;
  try {
    await app.failImages("data:image/png*");
    headless = true;
  } catch (error) {
    if (!(error instanceof Error && error.message.includes("failImages") && error.message.includes("headless only"))) throw error;
  }
  const expected = headless ? "资源 · loading" : "资源 · loaded";
  await app.waitFor(expected);
  await app.press("id:bad-source");
  await app.waitFor("资源 · error");
  expect(app.shows("暂无预览")).toBe(true);
  expect(app.accessibility("role:image[山间日出]")?.busy).toBe(false);
  await app.press("id:clear-source");
  expect(app.shows("资源 · idle")).toBe(true);
  await app.press("id:local-source");
  await app.waitFor(expected);
  expect(app.shows("暂无预览")).toBe(false);
});

test("Svg decodes an asset and replaces inline XML independently", async () => {
  const app = await open("./media.fixture.tsx", { platform: "windows", width: 520, height: 680 });
  let expected = ".svg · loaded / XML · loaded";
  try {
    await app.failImages("data:image/x-unused*");
    expected = ".svg · loading / XML · loading";
  } catch (error) {
    if (!(error instanceof Error && error.message.includes("failImages") && error.message.includes("headless only"))) throw error;
  }
  await app.waitFor(expected);
  expect(app.shows("role:image[计时器]")).toBe(true);
  await app.press("id:svg-sunset");
  await app.waitFor("role:image[山间日落]");
  await app.waitFor(expected);
  await app.press("id:svg-sunset");
  await app.waitFor("role:image[山间晴天]");
  await app.waitFor(expected);
  if (expected.includes("loading")) {
    // NSH replaces the data payload with a cache key before the host receives it.
    await app.failImages("data:image/svg+xml*");
    await app.waitFor(".svg · loading / XML · error");
  }
});

test("Scroll reports user movement and returns through ScrollRef", async () => {
  const app = await open(entry, desktop);
  expect(app.shows("role:region[历史记录]")).toBe(true);
  await app.scroll("id:activity", 120);
  await app.waitFor("已滚动");
  await app.press("id:activity-top");
  await app.waitFor("位于顶部");
});

test("Command follows initial and changed ids with native Enter, including compact English controls", async () => {
  const app = await open("./interaction.fixture.tsx", desktop);
  const field = "label:Search commands";
  expect(app.layout("role:option[One]")?.height).toBe(32);
  expect(app.shows("label:11 more")).toBe(true);
  await app.type(field, "");
  await app.keyboard.press("enter");
  expect(app.shows("Result two")).toBe(true);
  await app.press("First");
  await app.type(field, "");
  await app.keyboard.press("enter");
  expect(app.shows("Result one")).toBe(true);
  await app.type(field, "zzz");
  await app.waitFor("No matching commands");
  expect(app.shows("Details body")).toBe(true);
  await app.press("role:button[Details]");
  expect(app.shows("Details body")).toBe(false);
});

test("Command vetoing just the query preserves native highlight without reporting temporary rows", async () => {
  const app = await open("./interaction.fixture.tsx", desktop);
  const field = "label:Read-only query";
  await app.type(field, "r");
  expect(app.value(field)).toBe("");
  await app.keyboard.press("down");
  expect(app.shows("Moves red,blue")).toBe(true);
  await app.type(field, "z");
  expect(app.value(field)).toBe("");
  await app.keyboard.press("enter");
  expect(app.shows("Result blue")).toBe(true);
  expect(app.shows("Moves red,blue")).toBe(true);
  await app.keyboard.press("up");
  expect(app.shows("Moves red,blue,red")).toBe(true);
});

test("Command recovers from a veto that also removes the highlighted item", async () => {
  const app = await open("./interaction.fixture.tsx", desktop);
  const field = "label:Read-only query";
  await app.type(field, "");
  await app.keyboard.press("down");
  expect(app.shows("Moves red,blue")).toBe(true);
  await app.type(field, "x");
  await app.waitFor("role:option[Green]");
  expect(app.value(field)).toBe("");
  await app.keyboard.press("down");
  await app.keyboard.press("enter");
  expect(app.shows("Result green")).toBe(true);
  expect(app.texts().some((text) => text.startsWith("Moves ") && text.endsWith(",green"))).toBe(true);
});
