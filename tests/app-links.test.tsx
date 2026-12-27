import { expect, open, test } from "nsh/test";
import { createAppLink, parseAppLink } from "../src/framework/app-links";

const desktop = { platform: "windows", width: 1280, height: 800 } as const;

test("app links preserve encoded paths and decode query values once", () => {
  const path = "/orders/%E5%8C%97?tab=a%2Bb&q=a+b&value=%252F";
  expect(createAppLink("Store-1", path)).toBe("store-1://" + path.slice(1));
  const link = parseAppLink("STORE-1://" + path, ["store-1"])!;
  expect(link.fullPath).toBe(path);
  expect(link.path).toBe("/orders/%E5%8C%97");
  expect(link.query.tab).toBe("a+b");
  expect(link.query.q).toBe("a b");
  expect(link.query.value).toBe("%2F");
  expect(parseAppLink("store://orders/?q=one", ["store"])?.fullPath).toBe("/orders?q=one");
  expect(parseAppLink("store://orders/", ["store"])?.path).toBe("/orders");
  expect(createAppLink("store", "/?q=one")).toBe("store:///?q=one");
  expect(createAppLink("store", "//orders")).toBe(null);
  expect(createAppLink("https", "/orders")).toBe(null);
});

test("app links reject foreign protocols, ambiguous paths and malformed encodings", () => {
  for (const value of [
    "store:orders", "else://orders", "https://orders", "store://orders:80", "store://user@orders",
    "store://orders/..", "store://orders/%2e%2e", "store://orders/%2fadmin", "store://orders/%5C",
    "store://orders//1", "store://orders#admin", "store://orders?q=%0a", "store://orders/%zz",
    "store://orders?q=%FF", "store://orders\u0000",
  ]) expect(parseAppLink(value, ["store", "https"])).toBe(null);
});

test("app links use named route permissions for both generation and navigation", async () => {
  const app = await open("./app-links.fixture.tsx", desktop);
  expect(app.shows("Private page")).toBe(true);
  expect(app.shows("Unknown scheme")).toBe(true);
  await app.press("Order");
  await app.waitFor("Opened old-store://orders/A%20B?tab=a%2Bb");
  await app.press("Admin");
  await app.waitFor("Rejected store://admin");
  await app.press("Guard");
  await app.waitFor("Rejected store://orders/blocked");
  expect(app.shows("/orders/A%20B?tab=a%2Bb")).toBe(true);
});

test("workbench cold and warm activation keep history and protect unsaved settings", async () => {
  const app = await open("../App.tsx", { ...desktop, urlScheme: "maomi-ui://settings" }).catch(error => {
    if (error.code === "ERR_NSH_TEST_UNSUPPORTED") return null;
    throw error;
  });
  if (!app) return;
  await app.waitFor("id:settings-notifications");
  await app.openWithUrl("maomi-ui://settings");
  await app.press("id:settings-notifications");
  await app.openWithUrl("maomi-ui://orders");
  await app.press("继续编辑");
  expect(app.shows("存在未保存的草稿")).toBe(true);
  await app.openWithUrl("maomi-ui://orders");
  await app.press("放弃");
  await app.waitFor("id:orders-page");
  await app.openWithUrl("maomi-ui://orders");
  await app.openWithUrl("maomi-ui://unknown");
  await app.press("id:route-back");
  await app.waitFor("id:settings-page");
});
