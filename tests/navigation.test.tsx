import { expect, open, test } from "nsh/test";

function fixture() {
  return open("./navigation.fixture.tsx", { width: 640, height: 720, platform: "windows" });
}

test("tab selection skips disabled entries and keeps keyboard focus across multiple moves", async () => {
  const app = await fixture();
  await app.keyboard.press("tab");
  await app.keyboard.press("right");
  expect(app.shows("Panel three")).toBe(true);
  expect(app.accessibility("role:tab[Three]")?.selected).toBe(true);
  await app.keyboard.press("home");
  expect(app.shows("Panel one")).toBe(true);
  await app.keyboard.press("end");
  expect(app.shows("Panel three")).toBe(true);
});

test("controlled tabs re-read disabled keys, reject changes and clear an invalid panel", async () => {
  const app = await fixture();
  expect(app.enabled("Two")).toBe(false);
  await app.press("Unlock");
  expect(app.enabled("Two")).toBe(true);
  await app.press("Two");
  expect(app.shows("Panel two")).toBe(true);
  await app.press("Reject");
  await app.press("One");
  expect(app.shows("Panel two")).toBe(true);
  await app.press("Clear");
  expect(app.shows("Panel missing")).toBe(false);
  expect(app.shows("Panel two")).toBe(false);
});

test("toolbar is a single tab stop and arrows move past disabled commands without firing them", async () => {
  const app = await fixture();
  expect(app.shows("role:toolbar[Actions]")).toBe(true);
  await app.keyboard.press("tab");
  await app.keyboard.press("tab");
  await app.keyboard.press("right");
  expect(app.shows("Last -")).toBe(true);
  await app.keyboard.press("enter");
  expect(app.shows("Last paste")).toBe(true);
  await app.keyboard.press("home");
  await app.keyboard.press("space");
  expect(app.shows("Last cut")).toBe(true);
});

test("multiple accordion panels stay open when the parent rejects a close", async () => {
  const app = await fixture();
  await app.press("First");
  await app.press("Second");
  expect(app.shows("First details")).toBe(true);
  expect(app.shows("Second details")).toBe(true);
  await app.press("Reject");
  await app.press("First");
  expect(app.accessibility("role:button[First]")?.expanded).toBe(true);
  expect(app.shows("First details")).toBe(true);
  expect(app.enabled("Last")).toBe(false);
  expect(app.shows("Last details")).toBe(false);
});
