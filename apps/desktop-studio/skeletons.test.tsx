import { expect, open, test } from "nsh/test";

test("skeleton layouts, search, animation selection and copied TSX", async () => {
  const app = await open("./App.tsx", { width: 1050, height: 770, reducedMotion: false });
  await app.waitFor("id:tile-Orbit");
  await app.press("id:category-2");
  await app.waitFor("id:tile-TableLoading");
  expect(app.shows("id:tile-DotSpin")).toBe(false);
  expect(app.layout("id:tile-GalleryLoading")?.clipped).toBe(false);
  expect((app.layout("id:tile-TableLoading")?.width ?? 0) >= 300).toBe(true);
  await app.type("id:component-search", "图文详情");
  await app.waitFor("id:tile-ArticleLoading");
  expect(app.shows("id:tile-TableLoading")).toBe(false);
  await app.press("id:code-ArticleLoading");
  await app.waitFor("id:source-text");
  for (const mode of ["pulse", "wave", "shimmer"]) {
    await app.press("id:skeleton-" + mode);
    await app.waitUntil(() => app.texts("id:source-text")[0].includes('animation="' + mode + '"'));
  }
  await app.press("id:detail-close");
  await app.press("id:clear-search");
  await app.setViewport(620, 490);
  await app.type("id:component-search", "图片墙");
  await app.waitFor("id:tile-GalleryLoading");
  await app.press("id:code-GalleryLoading");
  await app.waitFor("id:source-text");
  await app.press("id:skeleton-wave");
  await app.press("id:detail-copy");
  await app.waitUntil(() => !!app.clipboard()?.includes('animation="wave"'));
  expect(app.clipboard()).toBe(app.texts("id:source-text")[0]);
  await app.press("id:detail-close");
});

test("the last skeleton remains reachable in the full catalogue on small windows", async () => {
  const app = await open("./App.tsx", { width: 620, height: 490, reducedMotion: true });
  await app.waitFor("id:tile-Orbit");
  await app.scroll("id:components-grid", 5000);
  await app.waitFor("id:tile-GalleryLoading");
  expect(app.layout("id:tile-GalleryLoading")?.clipped).toBe(false);
});
