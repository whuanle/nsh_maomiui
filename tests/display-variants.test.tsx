import { expect, open, test } from "nsh/test";

const example = () => open("./display-variants.fixture.tsx", { platform: "windows", width: 520, height: 730 });

test("display variants preserve labels, expose exact counts and accept conditional classes", async () => {
  const app = await example();
  expect(app.spanStyle("text:Review").fontSize).toBe(18);
  expect(app.spanStyle("text:Review").color).toBe("#722ed1ff");
  expect(app.spanStyle("text:★").color).toBe("#722ed1ff");
  const star = app.layout("text:★")!;
  expect(app.layout("id:badge")!.x - star.x - star.width).toBe(36);
  expect(app.layout("id:rule")?.height).toBe(2);
  expect(app.shows("New 99+")).toBe(true);
  expect(app.accessibility("id:badge")?.label).toBe("New 120");
  expect(app.viewStyle("id:badge")?.backgroundColor).toBe("#722ed1ff");
  expect(app.spanStyle("id:zero >> text:0").fontWeight).toBe(700);
  expect(app.spanStyle("text:No photo").color).toBe("#773311ff");
  expect(app.spanStyle("text:AL").color).toBe("#1c5fb7ff");
  expect(app.spanStyle("text:+1").fontWeight).toBe(700);
  const distance = () => app.layout("id:bob")!.x - app.layout("id:alice")!.x;
  expect(distance()).toBe(36);
  await app.press("Change");
  expect(app.shows("id:badge")).toBe(false);
  expect(app.spanStyle("text:Review").color).toBe("#228811ff");
  expect(distance()).toBe(24);
  await app.press("Change");
  expect(app.shows("New 99+")).toBe(true);
});

test("toggle choices keep their state and OTP preserves input when changing variants", async () => {
  const app = await example();
  await app.press("id:highlight");
  expect(app.spanStyle("text:Highlight").underline).toBe(true);
  await app.press("id:a");
  expect(app.accessibility("id:a")?.pressed).toBe("true");
  await app.press("id:b");
  expect(app.accessibility("id:a")?.pressed).toBe("false");
  expect(app.viewStyle("id:b")?.backgroundColor).toBe("#197637ff");
  expect(app.spanStyle("text:Second").fontWeight).toBe(700);
  await app.type("id:otp-variant", "12");
  await app.press("Change");
  expect(app.value("id:otp-variant")).toBe("12");
  expect(app.spanStyle("text:30 – 80").fontWeight).toBe(700);
  expect(app.shows("45%")).toBe(true);
  expect(app.shows("45 of 100")).toBe(true);
  expect(app.layout("id:progress-steps")?.height).toBe(10);
  await app.press("Next");
  expect(app.shows("100%")).toBe(true);
  expect(app.shows("100 of 100")).toBe(true);
});

test("feedback cards update variant colors by key and respect class overrides", async () => {
  const app = await example();
  expect(app.spanStyle("text:Ready").fontWeight).toBe(700);
  expect(app.spanStyle("text:Next").fontWeight).toBe(700);
  await app.press("Show");
  expect(app.viewStyle("id:message-job")?.backgroundColor).toBe("#722ed1ff");
  expect(app.spanStyle("text:Working").color).toBe("#ffffffff");
  expect(app.viewStyle("id:notify-result")?.backgroundColor).toBe("#f1f2f3ff");
  await app.press("id:notify-close-result");
  await app.press("Replace");
  expect(app.viewStyle("id:message-job")?.backgroundColor).toBe("#197637ff");
  expect(app.shows("Done")).toBe(true);
});
