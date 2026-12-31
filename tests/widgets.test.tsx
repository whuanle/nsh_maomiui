import { expect, open, test } from "nsh/test";

test("switching widget designs keeps controlled and uncontrolled state and native roles", async () => {
  const app = await open("../cases/widgets-case.tsx", { reducedMotion: false });
  await app.press("id:widgets-like");
  await app.press("id:widgets-star");
  const background = () => app.viewStyle("id:widgets-like")?.backgroundColor;
  const initial = background();
  for (const skin of ["aurora", "paper", "maomi"]) {
    await app.press("id:skin-" + skin);
    await app.waitFor(skin.toUpperCase());
    expect(app.shows("129")).toBe(true);
    expect(app.accessibility("id:widgets-star")?.selected).toBe(true);
    if (skin === "maomi") expect(background()).toBe(initial);
    else expect(background()).not.toBe(initial);
  }
  await app.press("id:widgets-like");
  await app.waitFor("128");
});

test("styles stay local and rejected actions cannot commit or double submit", async () => {
  const app = await open("./widgets.fixture.tsx", { reducedMotion: true });
  expect(app.viewStyle("id:outside")?.backgroundColor).not.toBe(app.viewStyle("id:inside")?.backgroundColor);
  await app.press("Contrast");
  expect(app.viewStyle("id:outside")?.backgroundColor).toBe(app.viewStyle("id:inside")?.backgroundColor);
  await app.press("Contrast");
  await app.press("id:control");
  expect(app.accessibility("id:control")?.selected).toBe(false);
  await app.press("id:inside");
  await app.waitFor("Try again");
  expect(app.accessibility("id:inside")?.selected).toBe(false);
  await app.press("id:inside");
  await app.waitFor("8");
  await app.press("id:control");
  expect(app.accessibility("id:control")?.selected).toBe(true);
  await app.press("Double");
  await app.waitFor("Calls 1 Total 5");
  expect(app.shows("100%")).toBe(true);
});

test("copy uses the injected service and only confirms successful writes", async () => {
  const app = await open("./widgets.fixture.tsx", { reducedMotion: true });
  await app.press("id:copy");
  await app.waitFor("Failed");
  await app.press("Request");
  await app.press("id:copy");
  await app.waitFor("Requested");
  expect(app.shows("Confirmed-")).toBe(true);
  await app.press("Change before completion");
  await app.waitFor("Finished-idle");
  expect(app.shows("Confirmed-slow")).toBe(false);
  await app.press("Ready");
  await app.press("id:copy");
  await app.waitFor("Copied");
  expect(app.shows("Confirmed-ready")).toBe(true);
  await app.waitFor("Copy");
});
