import { expect, open, test } from "nsh/test";
import { findComponents } from "../src/workbench/pages/showcaseCatalog";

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
  await app.press("id:gallery-nav-glassStudio");
  await app.waitUntil(() => app.shows("id:gallery-source") && app.value("id:gallery-source")?.includes("function GlassStudio()") === true);
  await app.press("id:gallery-nav-terminalStudio");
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
