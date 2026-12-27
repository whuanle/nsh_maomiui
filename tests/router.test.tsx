import { expect, open, test } from "nsh/test";
import { createRouter } from "../src/framework/router";

const routes = { home: "/", order: "/orders/:id", create: "/orders/new" };

test("router resolves parameters, reserved literal pages and canonical queries", () => {
  const router = createRouter({ routes, initial: "/" });
  expect(router.lastAction()).toBe(null);
  const target = { name: "order", params: { id: "北/1" }, query: { tab: "a+b", q: "A B" } } as const;
  const match = router.resolve(target)!;
  expect(match.fullPath).toBe("/orders/%E5%8C%97%2F1?q=A%20B&tab=a%2Bb");
  expect(router.resolve(match.fullPath)).toEqual(match);
  expect(router.resolve("/orders/new/")?.name).toBe("create");
  expect(router.resolve({ name: "order", params: { id: "new" } })).toBe(null);
  expect(router.resolve({ name: "order" })).toBe(null);
  expect(router.push("/orders/%ZZ")).toBe(false);
  expect(router.push("/missing")).toBe(false);
  expect(router.canGoBack()).toBe(false);
  expect(router.push(target)).toBe(true);
  expect(router.lastAction()).toBe("push");
  expect(router.push("/orders/北%2F1?tab=a%2Bb&q=A+B")).toBe(false);
  expect(router.back()).toBe(true);
  expect(router.lastAction()).toBe("back");
  expect(router.current().name).toBe("home");
  expect(router.forward()).toBe(true);
  expect(router.lastAction()).toBe("forward");
  expect(router.current().params.id).toBe("北/1");
});

test("router validates registrations and does not mutate history on a veto or stale retry", () => {
  expect(() => createRouter({ routes: { ...routes, other: "/orders/:code" }, initial: "/" })).toThrow("Duplicate");
  expect(() => createRouter({ routes, initial: "/absent" })).toThrow("initial");
  let block = false;
  let resume: () => boolean = () => true;
  const router = createRouter({ routes, initial: "/", beforeEach: ({ retry }) => {
    if (block) resume = retry;
    return !block;
  } });
  router.push("/orders/1");
  router.push("/orders/2");
  router.back();
  block = true;
  expect(router.push("/orders/new")).toBe(false);
  expect(router.lastAction()).toBe("back");
  expect(router.canGoForward()).toBe(true);
  block = false;
  router.replace("/orders/3");
  expect(router.lastAction()).toBe("replace");
  expect(resume()).toBe(false);
  expect(router.forward()).toBe(true);
  expect(router.current().params.id).toBe("2");
  router.back();
  expect(router.current().params.id).toBe("3");
  router.push("/orders/new");
  expect(router.canGoForward()).toBe(false);
});

const desktop = { platform: "windows", width: 1280, height: 800 } as const;

test("route pages can use the nearest router and replace the active detail tab", async () => {
  const app = await open("../cases/router-case.tsx", desktop);
  await app.press("查看订单 1042");
  await app.waitFor("/orders/1042?tab=summary");
  await app.press("查看物流");
  await app.waitFor("物流信息");
  await app.press("后退");
  await app.waitFor("订单列表");
  await app.press("前进");
  await app.waitFor("/orders/1042?tab=shipping");
  expect(app.shows("物流信息")).toBe(true);
});

test("workbench jump searches paths and preserves history through settings confirmation", async () => {
  const app = await open("../App.tsx", desktop);
  expect(app.enabled("id:route-back")).toBe(false);
  await app.keyboard.press("mod+k");
  await app.waitFor("label:搜索页面名称或路径");
  await app.type("label:搜索页面名称或路径", "/orders");
  await app.keyboard.press("enter");
  await app.waitFor("id:orders-page");
  expect(app.accessibility("id:nav-orders")?.selected).toBe(true);
  await app.press("id:nav-settings");
  await app.waitFor("id:settings-notifications");
  await app.press("id:settings-notifications");
  await app.press("id:route-back");
  await app.press("继续编辑");
  expect(app.enabled("id:route-forward")).toBe(false);
  expect(app.shows("存在未保存的草稿")).toBe(true);
  await app.press("id:route-back");
  await app.press("放弃");
  await app.waitFor("id:orders-page");
  await app.press("id:route-forward");
  await app.waitFor("id:settings-page");
  expect(app.enabled("id:settings-save")).toBe(false);
});

test("embedded route changes leave the workbench current page and history intact", async () => {
  const app = await open("../App.tsx", desktop);
  await app.press("id:nav-showcase");
  await app.type("id:playground-search", "RouterView");
  await app.press("id:playground-match-RouterView");
  await app.press("查看订单 1043");
  await app.waitFor("/orders/1043?tab=summary");
  expect(app.accessibility("id:nav-showcase")?.selected).toBe(true);
  await app.press("id:route-back");
  await app.waitFor("id:overview-page");
});

test("compact jump finds a translated page and shares history with the bottom bar", async () => {
  const app = await open("../App.tsx", { ...desktop, width: 390 });
  await app.press("id:bottom-orders");
  await app.press("id:navigation-menu");
  await app.press("id:route-jump");
  await app.type("label:搜索页面名称或路径", "分析");
  await app.keyboard.press("enter");
  await app.waitFor("id:analytics-page");
  await app.press("id:navigation-menu");
  await app.press("id:route-jump");
  await app.press("id:route-back");
  await app.waitFor("id:orders-page");
  expect(app.accessibility("id:bottom-orders")?.selected).toBe(true);
});
