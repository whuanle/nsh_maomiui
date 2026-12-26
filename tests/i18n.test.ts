import { expect, open, test } from "nsh/test";
import { createI18n } from "../src/framework";

test("framework messages are independent of application copy and substitute user text literally", () => {
  const zh = createI18n({ locale: "zh-CN" });
  expect(zh.t("app.title")).toBe("app.title");
  expect(zh.t("common.cancel")).toBe("取消");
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
