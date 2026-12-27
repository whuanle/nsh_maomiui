import { expect, open, test } from "nsh/test";

const fixture = () => open("./composite-variants.fixture.tsx", { width: 720, height: 800, platform: "windows" });

test("custom tabs keep keyboard activation and bottom navigation keeps accessible names", async () => {
  const app = await fixture();
  expect(app.spanStyle("text:Orders").color).toBe("#ffffffff");
  expect(app.layout("id:tabs")?.height).toBe(40);
  await app.keyboard.press("tab");
  await app.keyboard.press("right");
  expect(app.accessibility("role:tab[Archive]")?.selected).toBe(true);
  expect(app.accessibility("role:tab[Closed]")?.selected).toBe(true);
  expect(app.spanStyle("text:Closed").color).toBe("#722ed1ff");
  await app.press("Compact");
  expect(app.spanStyle("text:Archive").color).toBe("#722ed1ff");
  expect(app.layout("id:tabs")?.height).toBe(32);
  await app.press("Details");
  await app.waitFor("Delivery info");
  expect(app.spanStyle("text:Details").fontWeight).toBe(700);
});

test("striped table slots, colored pagination and summary use independent classes", async () => {
  const app = await fixture();
  expect(app.viewStyle("id:table-row-two")?.backgroundColor).toBe("#eeeeffff");
  expect(app.spanStyle("text:Count").color).toBe("#245611ff");
  expect(app.shows("8 pcs")).toBe(true);
  expect(app.layout("id:table-row-one")?.height).toBe(32);
  await app.press("Next");
  await app.press("Compact");
  await app.waitFor("3 / 5");
  expect(app.spanStyle("text:3 / 5").color).toBe("#112288ff");
});

test("command slots, shortcuts, link styles and conditional toast classes preserve actions", async () => {
  const app = await fixture();
  expect(app.shows("Find")).toBe(true);
  expect(app.shows("Enter to run")).toBe(true);
  expect(app.spanStyle("text:Report").underline).toBe(false);
  expect(app.viewStyle("id:status")?.backgroundColor).toBe("#722ed1ff");
  await app.press("Report");
  await app.waitFor("/report");
  await app.press("File");
  await app.waitFor("Ctrl+C");
  expect(app.spanStyle("text:Ctrl+C").color).toBe("#334455ff");
  await app.press("Copy");
  await app.waitFor("copied");
  await app.press("Compact");
  expect(app.viewStyle("id:status")?.backgroundColor).toBe("#234567ff");
  await app.press("Undo");
  await app.waitFor("Undone");
});

test("dialog confirmation stays disabled until consent and uses custom confirmation color", async () => {
  const app = await fixture();
  await app.press("Publish");
  await app.waitFor("Accept");
  expect(app.enabled("Accept")).toBe(false);
  await app.press("Agree");
  expect(app.enabled("Accept")).toBe(true);
  expect(app.viewStyle("role:button[Accept]")?.backgroundColor).toBe("#722ed1ff");
  await app.press("Accept");
  await app.waitFor("Published");
});

test("list separators preserve unchanged rows, and a styled grid supports cell navigation", async () => {
  const app = await open("./composite-variants-grid.fixture.tsx", { width: 640, height: 600, platform: "windows" });
  const list = () => app.texts().filter(text => /^(Header|Footer|Divider|\w+ \d+)$/.test(text));
  const original = list();
  expect(original.filter(text => text === "Divider").length).toBe(2);
  expect(original[0]).toBe("Header");
  expect(original.at(-1)).toBe("Footer");
  await app.keyboard.press("tab");
  await app.keyboard.press("right");
  await app.waitFor("Position 0,0");
  await app.keyboard.press("right");
  await app.waitFor("Position 0,1");
  await app.press("Change first");
  expect(list()[1].startsWith("New ")).toBe(true);
  expect(list().slice(2)).toEqual(original.slice(2));
  expect(app.layout("id:loading")?.height).toBe(46);
});
