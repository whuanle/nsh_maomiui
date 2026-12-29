import { expect, open, test } from "nsh/test";
import { createForm, createI18n, formatCalendarDate, parseLocalePack } from "../src/framework";
import { createRuntime } from "../src/framework/runtime";
import { frameworkMessages } from "../src/framework/foundation/i18n";
import french from "../examples/locale-packs/fr-FR.json";

test("translation packs work as JSON imports, strings and app-local runtime overrides", async () => {
  const fr = createI18n(parseLocalePack(french));
  expect(fr.t("form.required", { label: "Email" })).toBe("Email est obligatoire");
  expect(fr.t("common.retry")).toBe("Retry");
  const app = createRuntime({ initial: "/", fallbackLocale: "en-US", modules: [{
    name: "main", routes: { home: "/" },
    locales: { "fr-FR": { "file.choose": "Parcourir" }, "en-US": { help: "Help" } },
  }] });
  const form = createForm();
  form.registerField("email", { label: "Email", required: true, i18n: app.i18n });
  await form.submit();
  const tag = app.importLocalePack("\uFEFF" + JSON.stringify(french));
  expect(app.i18n.locale()).toBe("zh-CN");
  app.setLocale(tag);
  expect(form.getFieldError("email")).toEqual(["Email est obligatoire"]);
  expect(app.i18n.t("file.choose")).toBe("Choisir des fichiers");
  expect(app.i18n.t("help")).toBe("Help");
  app.importLocalePack({ locale: "en-US", messages: { help: "More help" } });
  expect(app.i18n.t("help")).toBe("More help");
  expect(() => app.importLocalePack({ locale: tag, messages: { "form.required": "Incorrect {name}" } })).toThrow("form.required");
  expect(form.getFieldError("email")).toEqual(["Email est obligatoire"]);
  const messages = { "form.required": "Veuillez remplir {label}" };
  app.importLocalePack({ locale: tag, messages });
  messages["form.required"] = "mutated";
  expect(form.getFieldError("email")).toEqual(["Veuillez remplir Email"]);
  expect(app.i18n.t("file.choose")).toBe("Parcourir");
  app.setLocale(app.importLocalePack({ locale: "ar", direction: "rtl", messages: { help: "مساعدة" } }));
  expect(app.i18n.direction()).toBe("rtl");
  app.setLocale(tag);
  expect(app.i18n.direction()).toBe("ltr");
  expect(app.i18n.t("help")).toBe("More help");
  app.dispose();
});

test("invalid packs fail before use while custom keys and repeated placeholders are allowed", () => {
  for (const value of ["{", null, [], {}, { locale: "en_US", messages: {} },
    { locale: "en", direction: "vertical", messages: {} }, { locale: "en", messages: [] },
    { locale: "en", messages: { greeting: 1 } }, { locale: "en", messages: { name: "  " } },
    { locale: "en", messages: { "form.min": "At least {limit}" } },
    { locale: "en", messages: { "common.retry": "Try {count}" } }]) {
    expect(() => parseLocalePack(value)).toThrow();
  }
  const dict = createI18n(parseLocalePack({ locale: "fr", messages: {
    "form.min": "{limit} / {label} / {limit}", "app.hello": "Bonjour {name}",
  } }));
  expect(dict.t("form.min", { label: "A", limit: 3 })).toBe("3 / A / 3");
  expect(dict.t("app.hello", { name: "Luc" })).toBe("Bonjour Luc");
});

test("both built-in catalogs have nonempty translations with the same parameters", () => {
  function parameters(messages: Record<string, string>) {
    return Object.entries(messages).map(([key, text]) => {
      if (!text.trim() || text === key) throw new Error("Missing translation for " + key);
      const names = new Set(text.match(/\{[^{}]+\}/g) ?? []);
      return [key, ...Array.from(names).sort()];
    }).sort(([a], [b]) => a.localeCompare(b));
  }
  expect(parameters(frameworkMessages.en)).toEqual(parameters(frameworkMessages.zh));
});

test("runtime locale changes reformat field errors and warnings and preserve callback snapshots", async () => {
  const app = createRuntime({ initial: "/", modules: [{
    name: "test", routes: { home: "/" },
    locales: { "en-US": { "form.min": "Minimum for {label} is {limit}" } },
  }] });
  const form = createForm({ score: 1, code: "x" });
  let snapshot: string[] = [];
  form.connect({ onFinishFailed: failure => { snapshot = failure.errorFields[0].errors; } });
  form.registerField("score", { i18n: app.i18n, label: "Score", rules: [
    { min: 5, warningOnly: true }, { min: 2 },
  ] });
  form.registerField("code", { i18n: app.i18n, rules: [{ len: 3, message: "APP_{limit}" }] });
  await form.submit();
  expect(form.getFieldWarning("score")).toEqual(["Score不能小于 5"]);
  app.setLocale("en-US");
  expect(form.getFieldError("score")).toEqual(["Minimum for Score is 2"]);
  expect(form.getFieldWarning("score")).toEqual(["Minimum for Score is 5"]);
  expect(form.getFieldError("code")).toEqual(["APP_{limit}"]);
  expect(snapshot).toEqual(["Score不能小于 2"]);
  app.dispose();
});

test("search and no-match messages follow the provider", async () => {
  const app = await open("./component-i18n.fixture.tsx", { width: 640, height: 800 });
  await app.press("Switch");
  await app.press("id:options");
  await app.waitFor("No matching options");
  expect(app.count("label:Search options")).toBe(1);
});

test("switching dictionaries updates visible defaults without submitting again or losing edits", async () => {
  const app = await open("./component-i18n.fixture.tsx", { width: 640, height: 800 });
  await app.type("id:email", "draft");
  await app.press("Submit");
  await app.waitFor("账号不能为空");
  expect(app.shows("请输入有效的电子邮箱")).toBe(true);
  expect(app.shows("暂无数据")).toBe(true);
  expect(app.accessibility("id:pages")?.label).toBe("分页");
  await app.press("Switch");
  expect(app.shows("Account is required")).toBe(true);
  expect(app.shows("Enter a valid email address")).toBe(true);
  expect(app.shows("No data")).toBe(true);
  expect(app.shows("Choose files")).toBe(true);
  expect(app.accessibility("id:pages")?.label).toBe("Pagination");
  expect(app.count("role:combobox[Page size]")).toBe(1);
  expect(app.count("label:Next page")).toBe(1);
  expect(app.value("id:email")).toBe("draft");
  expect(app.shows("APP_ERROR")).toBe(true);
  await app.press("Switch");
  expect(app.shows("账号不能为空")).toBe(true);
  expect(app.shows("Account is required")).toBe(false);
  expect(app.shows("checks 1")).toBe(true);
});

test("framework messages are independent of application copy and substitute user text literally", () => {
  const zh = createI18n({ locale: "zh-CN" });
  expect(zh.t("app.title")).toBe("app.title");
  expect(zh.t("common.cancel")).toBe("取消");
  const regional = createI18n({ locale: "ZH-Hans" });
  expect(regional.t("date.choose")).toBe("选择日期");
  expect(formatCalendarDate(regional, new Date("2026-01-02"))).toBe("2026年1月2日");
  expect(zh.t("constructor")).toBe("constructor");
  const en = createI18n({
    locale: "en-US",
    fallbackMessages: { caption: "Fallback", "common.cancel": "Dismiss" },
    messages: { caption: "{customer} / {count} / {customer} / {missing}" },
  });
  expect(en.t("common.cancel")).toBe("Dismiss");
  expect(en.t("common.confirm")).toBe("Confirm");
  expect(en.t("caption", { customer: "$&{count}", count: 0 })).toBe("$&{count} / 0 / $&{count} / {missing}");
  expect(en.formatPercent(0.75)).toBe("75%");
  expect(en.formatList(["A", "B"])).toContain("B");
  expect(en.formatRelativeTime(2, "day")).toContain("2");
  expect(createI18n({ locale: "ar", direction: "rtl" }).direction()).toBe("rtl");
});

test("localized empty state blocks duplicate retries and resizes placeholders in place", async () => {
  const app = await open("./i18n.fixture.tsx", { width: 480, height: 320 });
  expect(app.layout("id:placeholder")?.height).toBe(16);
  await app.press("重试");
  expect(app.shows("正在同步")).toBe(true);
  expect(app.accessibility("id:results")?.busy).toBe(true);
  expect(app.enabled("role:button[重试]")).toBe(false);
  expect(app.layout("id:placeholder")?.height).toBe(54);
  await app.press("完成");
  expect(app.shows("暂无记录")).toBe(true);
  expect(app.enabled("role:button[重试]")).toBe(true);
  expect(app.layout("id:placeholder")?.height).toBe(16);
});
