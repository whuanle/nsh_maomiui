import { expect, open, test, type App } from "nsh/test";

const desktop = { platform: "windows", width: 1280, height: 800 } as const;
const key = "maomi.settings.v1";
const saved = { locale: "en-US", density: "compact", notifications: false };

test("desktop preferences persist and all-day quiet mode also blocks an explicit test", async () => {
  const app = await open("../App.tsx", desktop);
  await app.press("id:nav-settings");
  if (!app.shows("id:notification-test")) {
    expect(app.shows("当前环境无法使用桌面通知。")).toBe(true);
    return;
  }
  await app.press("id:notification-quiet");
  await app.press("role:option[全天]");
  await app.press("id:notification-duration");
  await app.press("role:option[15 秒后]");
  await app.press("id:notification-private");
  await app.press("id:notification-attention");
  await app.press("id:notification-silent");
  expect(app.enabled("id:notification-test")).toBe(false);
  await app.press("id:settings-save");
  await app.waitFor("设置已保存");
  await app.press("id:notification-test");
  await app.waitFor("应用免打扰已生效，本次未发送。");
  const stored = app.storage()[key];
  expect(JSON.parse(stored)).toEqual({
    locale: "zh-CN", density: "standard", notifications: true, quiet: "always",
    notificationDuration: 15, hidePreview: true, attention: true, silent: true,
  });
  const restored = await open("../App.tsx", { ...desktop, storage: { [key]: stored } });
  await restored.press("id:nav-settings");
  await restored.waitFor("15 秒后");
  expect(restored.shows("全天")).toBe(true);
  expect(restored.accessibility("id:notification-private")?.checked).toBe("true");
  expect(restored.enabled("id:settings-save")).toBe(false);
});

async function turnOffNotifications(app: App) {
  const control = "id:settings-notifications";
  expect(app.accessibility(control)?.checked).toBe("true");
  await app.press(control);
  expect(app.accessibility(control)?.checked).toBe("false");
  expect(app.shows("存在未保存的草稿")).toBe(true);
}

test("settings cancel, Escape, reset and confirmed departure preserve the intended route", async () => {
  const app = await open("../App.tsx", desktop);
  await app.press("id:nav-settings");
  await turnOffNotifications(app);
  await app.press("id:nav-orders");
  await app.press("继续编辑");
  expect(app.shows("存在未保存的草稿")).toBe(true);
  await app.press("id:nav-overview");
  await app.keyboard.press("escape");
  await app.waitFor("role:alertdialog", { state: "gone" });
  await app.press("id:settings-reset");
  await app.press("放弃");
  expect(app.shows("id:settings-page")).toBe(true);
  expect(app.enabled("id:settings-save")).toBe(false);
  await app.press("English");
  await app.press("id:nav-orders");
  await app.press("放弃");
  await app.waitFor("id:orders-page");
  await app.press("id:nav-settings");
  expect(app.enabled("id:settings-save")).toBe(false);
  expect(app.accessibility("role:radio[中文]")?.checked).toBe("true");
});

test("settings save applies the persisted snapshot, preview keeps preferences intact", async () => {
  const app = await open("../App.tsx", desktop);
  await app.press("id:nav-settings");
  await app.press("English");
  await app.press("id:settings-density");
  await app.press("紧凑");
  await turnOffNotifications(app);
  expect(app.layout("id:nav-orders")?.height).toBe(40);
  await app.press("id:settings-save");
  await app.waitFor("Settings saved");
  expect(app.layout("id:nav-orders")?.height).toBe(36);
  expect(JSON.parse(app.storage()[key])).toEqual(saved);
  await app.press("id:nav-showcase");
  await app.press("id:playground-density");
  await app.press("Comfortable");
  await app.press("id:nav-settings");
  expect(app.shows("Compact")).toBe(true);
  expect(app.enabled("id:settings-save")).toBe(false);
  expect(JSON.parse(app.storage()[key])).toEqual(saved);
});

test("Tab from density reaches the notification switch and Space restores the saved value", async () => {
  const target = await open("./navigation-state.fixture.tsx", desktop);
  const mac = target.shows("macos");
  target.dispose();
  const app = await open("../App.tsx", desktop);
  await app.press("id:nav-settings");
  await turnOffNotifications(app);
  expect(app.enabled("id:settings-save")).toBe(true);
  if (mac) {
    // AppKit clicks leave keyboard focus outside the Select. Tab through
    // menu, back, jump, sidebar toggle, sidebar and language to reach it.
    for (let i = 0; i < 7; i++) await app.keyboard.press("tab");
    await app.keyboard.press("space");
  } else {
    await app.press("id:settings-density");
  }
  await app.waitFor("紧凑");
  await app.keyboard.press("escape");
  await app.waitFor("紧凑", { state: "gone" });
  await app.keyboard.press("tab");
  await app.keyboard.press("space");
  expect(app.accessibility("id:settings-notifications")?.checked).toBe("true");
  expect(app.shows("存在未保存的草稿")).toBe(false);
  expect(app.enabled("id:settings-save")).toBe(false);
});

test("settings startup restores valid preferences and ignores malformed storage", async () => {
  for (const value of [JSON.stringify(saved), "{", '{"locale":"de-DE"}']) {
    const app = await open("../App.tsx", { ...desktop, storage: { [key]: value } });
    await app.press("id:nav-settings");
    const valid = value === JSON.stringify(saved);
    expect(app.shows(valid ? "Compact" : "标准")).toBe(true);
    expect(app.accessibility("id:settings-notifications")?.checked).toBe(valid ? "false" : "true");
    expect(app.enabled("id:settings-save")).toBe(false);
  }
});

test("settings late read preserves edits, failure can retry, save A leaves B dirty", async () => {
  const app = await open("./settings-adapter.tsx", desktop);
  await app.press("id:nav-settings");
  await app.press("English");
  await app.press("resolve read");
  expect(app.accessibility("role:radio[English]")?.checked).toBe("true");
  expect(app.shows("紧凑")).toBe(true);
  await app.press("id:settings-save");
  await app.waitFor("保存失败，请重试");
  expect(app.shows("存在未保存的草稿")).toBe(true);
  await app.press("id:settings-save");
  await app.press("id:settings-notifications");
  expect(app.enabled("id:settings-save")).toBe(false);
  expect(app.enabled("id:settings-reset")).toBe(false);
  await app.press("id:nav-overview");
  expect(app.shows("id:settings-page")).toBe(true);
  await app.press("resolve write");
  await app.waitFor("Unsaved draft");
  expect(app.shows("writes 2")).toBe(true);
  expect(JSON.parse(app.storage()[key])).toEqual({ ...saved, notifications: true });
  await app.press("id:settings-save");
  await app.waitFor("Settings saved");
  expect(JSON.parse(app.storage()[key])).toEqual(saved);
});

test("controlled fields honor rejected changes, explicit null and disabled", async () => {
  const app = await open("./settings-controls.tsx", desktop);
  await app.press("Radio b");
  expect(app.shows("radio b")).toBe(true);
  expect(app.accessibility("role:radio[Radio a]")?.checked).toBe("true");
  await app.press("id:select");
  await app.press("role:option[Beta]");
  expect(app.shows("select b")).toBe(true);
  expect(app.shows("Alpha")).toBe(true);
  await app.press("role:combobox[Choose]");
  await app.press("role:option[Beta]");
  expect(app.shows("combo b")).toBe(true);
  expect(app.value("id:combo")).toBe("Alpha");
  await app.type("label:Seats", "");
  await app.keyboard.press("up");
  expect(app.shows("number 6")).toBe(true);
  expect(app.value("id:number")).toBe("5");
  await app.press("clear");
  expect(app.accessibility("role:radio[Radio a]")?.checked).toBe("false");
  expect(app.shows("empty select")).toBe(true);
  expect(app.value("id:combo")).toBe("");
  expect(app.value("id:number")).toBe("");
  await app.press("lock");
  for (const selector of ["role:radio[Radio b]", "id:select", "role:combobox[Choose]", "label:Seats"]) {
    expect(app.enabled(selector)).toBe(false);
  }
});

test("Chinese query, IME where supported, and number commit on Enter or blur", async () => {
  const app = await open("./settings-controls.tsx", desktop);
  await app.press("clear");
  await app.press("role:combobox[Choose]");
  // The Web driver accepts committed text but cannot simulate IME composition.
  try {
    await app.compose("id:combo", "ni");
    expect(app.shows("query []")).toBe(true);
    await app.compose("id:combo", "");
  } catch (error) {
    // This driver reports a plain Error instead of ERR_NSH_TEST_UNSUPPORTED.
    if (!(error instanceof Error && error.message.startsWith("`compose` runs headless"))) throw error;
  }
  await app.type("id:combo", "你");
  expect(app.shows("query [你]")).toBe(true);
  await app.keyboard.press("escape");
  await app.type("id:edit", "9");
  expect(app.shows("committed [null]")).toBe(true);
  await app.keyboard.press("enter");
  expect(app.shows("committed [8]")).toBe(true);
  // End the submitted native editing session before starting another one.
  await app.type("label:Seats", "");
  expect(app.value("id:edit")).toBe("8");
  await app.type("id:edit", "");
  await app.keyboard.press("down");
  expect(app.value("id:edit")).toBe("7");
  await app.type("label:Seats", "");
  expect(app.shows("committed [7]")).toBe(true);
});

test("form validates, exposes a labelled field and coalesces duplicate submissions", async () => {
  const app = await open("./settings-controls.tsx", desktop);
  expect(app.shows("At most 8")).toBe(true);
  await app.press("Submit");
  expect(app.shows("Required")).toBe(true);
  expect(app.shows("attempts 0")).toBe(true);
  await app.type("role:spinbutton[Quantity]", "1");
  await app.press("Submit");
  expect(app.shows("Required")).toBe(false);
  expect(app.shows("attempts 1")).toBe(true);
});

test("settings late read keeps the active preview and a late read after save is ignored", async () => {
  const app = await open("./settings-adapter.tsx", desktop);
  await app.press("id:nav-showcase");
  await app.press("id:playground-density");
  await app.press("宽松");
  await app.press("resolve read");
  expect(app.layout("id:nav-settings")?.height).toBe(44);
  await app.press("id:nav-settings");
  expect(app.shows("紧凑")).toBe(true);
  expect(app.enabled("id:settings-save")).toBe(false);

  const next = await open("./settings-adapter.tsx", desktop);
  await next.press("id:nav-settings");
  await next.press("English");
  await next.press("id:settings-save");
  await next.press("id:settings-save");
  await next.press("resolve write");
  await next.press("resolve read");
  expect(next.shows("Settings saved")).toBe(true);
  expect(next.shows("Standard")).toBe(true);
});

test("settings failed write still merges a late read before retry", async () => {
  const app = await open("./settings-adapter.tsx", desktop);
  await app.press("id:nav-settings");
  await app.press("English");
  await app.press("id:settings-save");
  await app.waitFor("保存失败，请重试");
  await app.press("resolve read");
  expect(app.shows("保存失败，请重试")).toBe(true);
  expect(app.shows("紧凑")).toBe(true);
  expect(app.accessibility("role:radio[English]")?.checked).toBe("true");
  await app.press("id:settings-save");
  await app.press("resolve write");
  await app.waitFor("Settings saved");
  expect(JSON.parse(app.storage()[key]).density).toBe("compact");
});

test("settings read during write stays pending until failure then supplies reset defaults", async () => {
  const app = await open("./settings-adapter.tsx", desktop);
  await app.press("id:nav-settings");
  await app.press("English");
  await app.press("id:settings-save");
  await app.press("id:settings-save");
  await app.press("resolve read");
  expect(app.shows("标准")).toBe(true);
  expect(app.enabled("id:settings-save")).toBe(false);
  await app.press("fail write");
  await app.waitFor("保存失败，请重试");
  expect(app.shows("紧凑")).toBe(true);
  await app.press("id:settings-reset");
  await app.press("放弃");
  expect(app.shows("紧凑")).toBe(true);
  expect(app.accessibility("role:radio[中文]")?.checked).toBe("true");
  expect(app.enabled("id:settings-save")).toBe(false);
});
