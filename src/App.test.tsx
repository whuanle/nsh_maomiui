import { beforeEach, expect, open, test } from "nsh/test";
import type { App } from "nsh/test";

let app: App;

beforeEach(async () => {
  app = await open("../App.tsx");
});

test("renders the application shell", async () => {
  await app.waitFor("id:app-shell");
  await app.waitFor("id:overview-page");
  expect(app.shows("概览")).toBe(true);
});

test("navigates between application routes", async () => {
  await app.press("id:navigation-menu");
  await app.press("id:nav-orders");
  await app.waitFor("id:orders-page");
  expect(app.shows("订单")).toBe(true);
});

test("playground renders theme locale and density controls", async () => {
  await app.press("id:navigation-menu");
  await app.press("id:nav-showcase");
  await app.waitFor("id:component-showcase");
  await app.press("id:playground-switch");
  expect(app.shows("组件演练场")).toBe(true);
});
