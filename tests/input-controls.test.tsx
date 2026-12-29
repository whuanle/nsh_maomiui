import { expect, open, test } from "nsh/test";

const desktop = { platform: "windows", width: 1200, height: 820 } as const;
const entry = "../cases/controls-input-case.tsx";

test("Toggle and toolbar keyboard navigation skip disabled items and keep selection separate from focus", async () => {
  const app = await open(entry, desktop);
  const pressed = (id: string) => app.accessibility("id:" + id)?.pressed;
  await app.keyboard.press("tab");
  await app.keyboard.press("space");
  expect(pressed("bold")).toBe("true");
  await app.keyboard.press("tab");
  await app.keyboard.press("right");
  expect(pressed("align-left")).toBe("true");
  expect(app.enabled("id:align-center")).toBe(false);
  await app.keyboard.press("space");
  expect(pressed("align-right")).toBe("true");
  expect(pressed("align-left")).toBe("false");
  await app.press("id:italic");
  await app.press("id:underline");
  expect(pressed("italic")).toBe("true");
  expect(pressed("underline")).toBe("true");
  await app.press("id:input-reject");
  await app.press("id:align-left");
  expect(app.shows("最近请求 · left")).toBe(true);
  expect(pressed("align-right")).toBe("true");
  await app.press("id:input-reset");
  for (const id of ["bold", "align-left", "align-right", "italic", "underline"]) expect(pressed(id)).toBe("false");
});

test("TextArea commits multiline text, bounds paste by character and honors a parent veto", async () => {
  const app = await open(entry, desktop);
  await app.type("id:note", "甲");
  await app.keyboard.press("shift+enter");
  await app.type("id:note", "乙");
  await app.submit("id:note");
  expect(app.value("id:note")).toBe("甲\n乙");
  expect(app.shows("已保存 · 甲\n乙")).toBe(true);
  await app.press("id:input-reset");
  expect(app.value("id:note")).toBe("");
  await app.press("id:input-reject");
  await app.type("id:note", "x");
  expect(app.shows("最近请求 · x")).toBe(true);
  expect(app.value("id:note")).toBe("");
  await app.press("id:input-reject");
  await app.paste("id:note", { text: "a".repeat(31) + "🚲z" });
  expect(app.value("id:note")).toBe("a".repeat(31) + "🚲");
});

test("OtpInput paste, deletion, accepted completion and invalid submission", async () => {
  const app = await open(entry, desktop);
  await app.paste("id:otp", { text: "１２-34" });
  expect(app.value("id:otp")).toBe("1234");
  expect(app.shows("验证码位数 / 完成 / 提交 · 4 / 1 / 1")).toBe(true);
  await app.keyboard.press("backspace");
  expect(app.value("id:otp")).toBe("123");
  await app.press("id:input-reject");
  await app.type("id:otp", "5");
  expect(app.shows("最近请求 · 4")).toBe(true);
  expect(app.shows("验证码位数 / 完成 / 提交 · 3 / 1 / 1")).toBe(true);
  expect(app.value("id:otp")).toBe("123");
  await app.press("id:input-reject");
  await app.press("id:input-errors");
  await app.type("id:otp", "6");
  expect(app.shows("验证码无效")).toBe(true);
  expect(app.shows("验证码位数 / 完成 / 提交 · 4 / 2 / 1")).toBe(true);
  await app.press("id:input-reset");
  expect(app.value("id:otp")).toBe("");
  await app.press("id:input-lock");
  for (const id of ["bold", "align-left", "italic", "note", "otp", "level"]) expect(app.enabled("id:" + id)).toBe(false);
});

test("Slider commits by keyboard, Progress follows changes, indeterminate and rejected edits", async () => {
  const app = await open(entry, desktop);
  expect(app.shows("进度 · 25%")).toBe(true);
  await app.type("id:otp", "1");
  await app.keyboard.press("tab");
  await app.keyboard.press("end");
  expect(app.shows("进度 · 100%")).toBe(true);
  // NSH commits a held key on key-up or blur. Headless press simulates key-down.
  await app.keyboard.press("tab");
  expect(app.shows("已确认步骤 · 8")).toBe(true);
  await app.keyboard.press("shift+tab");
  await app.keyboard.press("home");
  await app.keyboard.press("right");
  await app.keyboard.press("right");
  await app.keyboard.press("tab");
  expect(app.shows("已确认步骤 · 2")).toBe(true);
  await app.press("id:pending");
  expect(app.shows("进度 · 加载中…")).toBe(true);
  expect(app.accessibility("id:progress")?.busy).toBe(true);
  await app.press("id:pending");
  expect(app.shows("进度 · 25%")).toBe(true);
  await app.press("id:input-reject");
  await app.type("id:otp", "2");
  await app.keyboard.press("tab");
  await app.keyboard.press("end");
  expect(app.shows("最近请求 · 8")).toBe(true);
  await app.keyboard.press("tab");
  expect(app.accessibility("label:步骤")?.value).toBe("2");
  expect(app.shows("已确认步骤 · 2")).toBe(true);
  expect(app.shows("进度 · 25%")).toBe(true);
});

test("TimeField steps by segment, resets and honors a parent veto", async () => {
  const app = await open(entry, desktop);
  await app.type("label:开始时间", "");
  await app.keyboard.press("left");
  await app.keyboard.press("up");
  expect(app.value("id:time")).toBe("10:30");
  await app.keyboard.press("right");
  await app.keyboard.press("down");
  expect(app.value("id:time")).toBe("10:29");
  await app.press("id:dates-reject");
  await app.type("label:开始时间", "");
  await app.keyboard.press("left");
  await app.keyboard.press("up");
  expect(app.shows("日期请求 · 11:29")).toBe(true);
  expect(app.value("id:time")).toBe("10:29");
  await app.press("id:dates-reset");
  expect(app.value("id:time")).toBe("08:00");
});

test("DatePicker Escape, bounded dates, accepted selection, veto and explicit clear", async () => {
  const app = await open(entry, desktop);
  const picker = "role:combobox[交付日]";
  await app.press(picker);
  await app.waitFor("label:2026-11-17");
  expect(app.enabled("label:2026-11-09")).toBe(false);
  expect(app.enabled("label:2026-11-26")).toBe(false);
  await app.keyboard.press("escape");
  await app.waitFor("label:2026-11-17", { state: "gone" });
  expect(app.shows("2026年11月16日")).toBe(true);
  await app.press(picker);
  await app.press("label:2026-11-18");
  await app.waitFor("2026年11月18日");
  await app.press("id:dates-reject");
  await app.press("label:清空日期");
  expect(app.shows("日期请求 · null")).toBe(true);
  expect(app.shows("2026年11月18日")).toBe(true);
  await app.press("id:dates-reject");
  await app.press("label:清空日期");
  expect(app.shows("选择日期")).toBe(true);
});

test("Calendar range start, end, custom disabled date, errors and cleared selection", async () => {
  const app = await open(entry, desktop);
  await app.waitUntil(() => !app.enabled("label:2026-12-16"));
  expect(app.enabled("label:2026-12-03")).toBe(false);
  await app.press("label:2026-12-11");
  expect(app.shows("日期请求 · 2026-12-11,")).toBe(true);
  expect(app.shows("日期范围 · 2026-12-07,2026-12-10")).toBe(true);
  await app.press("label:2026-12-14");
  expect(app.shows("日期范围 · 2026-12-11,2026-12-14")).toBe(true);
  expect(app.accessibility("label:2026-12-13")?.selected).toBe(true);
  await app.press("id:dates-reject");
  await app.press("label:2026-12-18");
  await app.press("label:2026-12-20");
  expect(app.shows("日期请求 · 2026-12-18,2026-12-20")).toBe(true);
  expect(app.accessibility("label:2026-12-18")?.selected).toBe(false);
  expect(app.accessibility("label:2026-12-13")?.selected).toBe(true);
  await app.press("id:dates-reset");
  expect(app.accessibility("label:2026-12-13")?.selected).toBe(false);
  await app.press("id:dates-errors");
  for (const text of ["时间冲突", "请修改交付日", "请更改预订范围"]) expect(app.shows(text)).toBe(true);
  await app.press("id:dates-lock");
  for (const id of ["time", "date", "calendar"]) expect(app.enabled("id:" + id)).toBe(false);
});

test("TimeField edits digits on the native segments and stops at both bounds", async () => {
  const app = await open(entry, desktop);
  const keys = async (...keys: string[]) => {
    for (const key of keys) await app.keyboard.press(key);
  };
  await app.type("label:开始时间", "");
  await keys("left", "1", "6", "3", "0");
  expect(app.value("id:time")).toBe("16:30");
  expect(app.shows("日期请求 · 16:30")).toBe(true);
  await keys("left", "1", "8", "0", "0", "up");
  expect(app.value("id:time")).toBe("18:00");
  expect(app.shows("日期请求 · 18:00")).toBe(true);
  await app.press("id:dates-reset");
  await app.type("label:开始时间", "");
  await keys("left", "right", "down");
  expect(app.value("id:time")).toBe("08:00");
  expect(app.shows("日期请求 · —")).toBe(true);
});

test("Calendar keyboard paging, week boundaries and rejected DatePicker open", async () => {
  const app = await open("./input-calendar.tsx", desktop);
  // Previous, month, year, next and the current date are five separate stops.
  for (let i = 0; i < 5; i++) await app.keyboard.press("tab");
  await app.keyboard.press("pagedown");
  expect(app.shows("label:2027-01-08")).toBe(true);
  await app.keyboard.press("pageup");
  await app.keyboard.press("right");
  await app.keyboard.press("enter");
  expect(app.shows("last 2026-12-09")).toBe(true);
  await app.keyboard.press("home");
  await app.keyboard.press("enter");
  expect(app.shows("last 2026-12-06")).toBe(true);
  await app.keyboard.press("end");
  await app.keyboard.press("space");
  expect(app.shows("last 2026-12-12")).toBe(true);
  await app.press("role:combobox[选择日期]");
  expect(app.shows("last true")).toBe(true);
  expect(app.shows("label:2026-11-13")).toBe(false);
});

test("Calendar refreshes cached predicate results when constraints change", async () => {
  const app = await open("./input-calendar.tsx", desktop);
  const first = "label:2026-12-04";
  const custom = "label:2026-12-14";
  expect(app.enabled(first)).toBe(true);
  expect(app.enabled(custom)).toBe(true);
  await app.press("Block");
  await app.waitUntil(() => !app.enabled(first) && !app.enabled(custom));
  await app.press("Block");
  await app.waitUntil(() => app.enabled(first) && app.enabled(custom));
  await app.press(custom);
  expect(app.shows("last 2026-12-14")).toBe(true);
});
