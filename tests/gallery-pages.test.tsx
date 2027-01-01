import { expect, open, test } from "nsh/test";
import { galleryMenu, galleryPath, showcaseIndex } from "../src/workbench/pages/showcaseCatalog";

// Exercise the actual sidebar, including the platform, emoji and experimental entries.
// A component rendered incidentally inside another example doesn't count as its page.
const core = showcaseIndex.filter(({ group, name }) => galleryPath(group, name).split("/")[0] === "maomi-ui");

test("every public maomi-ui component owns exactly one Gallery page", () => {
  const menu = galleryMenu.flatMap(section => section.groups);
  expect(new Set(core.map(item => item.group.id)).size).toBe(core.length);
  for (const { group, name } of core) {
    expect(group.names).toEqual([name]);
    expect(menu.filter(item => item.id === group.id).length).toBe(1);
    expect(group.title[0].includes(name)).toBe(true);
  }
});

for (const category of galleryMenu) {
  const items = core.filter(item => item.group.category === category.id);
  if (!items.length) continue;
  test("Gallery renders individual examples and sources in " + category.title[1], async () => {
    const app = await open("../Gallery.tsx", { platform: "windows", width: 1280, height: 850 });
    if (category.id !== "controls") await app.press("id:gallery-category-" + category.id);
    for (const { group, name } of items) {
      await app.press("id:gallery-nav-" + group.id);
      await app.waitUntil(() => app.texts("id:gallery-heading")[0] === group.title[0]);
      const demos = app.count("role:button[查看代码]");
      expect(demos).toBeGreaterThan(0);
      expect(app.count("role:button[打开文档]")).toBe(demos);
      const suffix = app.count("id:gallery-code-" + name) ? "-" + name : "";
      await app.press("id:gallery-code" + suffix);
      await app.waitFor("id:gallery-source");
      expect(app.value("id:gallery-source")).toContain("<" + name);
      if ("entry" in group) {
        expect(app.shows("role:tab[" + name + ".tsx]")).toBe(true);
        expect(app.shows("role:tab[" + name + ".css]")).toBe(true);
      }
    }
  }, 90000);
}
