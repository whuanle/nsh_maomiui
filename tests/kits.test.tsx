import { expect, open, test } from "nsh/test";

test("desktop tools search and share the draft across transitions and a native glass dialog", async () => {
  const app = await open("../cases/kits-case.tsx", { width: 560, height: 600, reducedMotion: false });
  await app.press("id:tools-item-upper");
  await app.waitFor("  HELLO, MAOMI!  ");
  await app.type("id:tools-search", "trim");
  await app.waitFor("id:tools-item-count", { state: "gone" });
  await app.press("id:tools-item-trim");
  await app.waitFor("Hello, Maomi!");
  expect(app.value("id:source")).toBe("  Hello, Maomi!  ");
  await app.press("id:inspect");
  await app.waitFor("id:details-glass");
  await app.press("id:close-result");
  await app.waitFor("id:details-glass", { state: "gone" });
  expect(app.value("id:tools-search")).toBe("trim");
});

test("kits stay scoped, merge defaults and defer to local styles and explicit transitions", async () => {
  const app = await open("./kits.fixture.tsx", { reducedMotion: false });
  expect(app.shows("text:outside:default")).toBe(true);
  expect(app.shows("text:inside:fade:0:150")).toBe(true);
  expect(app.shows("text:nested:fade:0:90")).toBe(true);
  expect(app.viewStyle("id:inside")?.backgroundColor).toBe("#334455ff");
  expect(app.viewStyle("id:local")?.backgroundColor).toBe("#112233ff");
  expect(app.viewStyle("id:outside")?.backgroundColor).not.toBe("#334455ff");
  await app.press("id:inside");
  expect(app.shows("id:quick")).toBe(false);
  await app.waitFor("Removed Q");
  await app.waitFor("id:explicit", { state: "gone" });
});

test("reduced motion overrides a kit and a component duration", async () => {
  const app = await open("./kits.fixture.tsx", { reducedMotion: true });
  await app.press("id:inside");
  await app.waitFor("Removed QE");
  expect(app.shows("id:explicit")).toBe(false);
});
