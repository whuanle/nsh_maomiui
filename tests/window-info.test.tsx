import { expect, open, test } from "nsh/test";

test("window metrics follow orientation and safe area on a single surface", async () => {
  const app = await open("./window-info.fixture.tsx", {
    width: 360, height: 760, safeArea: { top: 32, bottom: 20, left: 4, right: 8 },
  });
  const id = app.shows("Child") ? "main" : "surface";
  await app.waitFor(id + " 360x760 portrait");
  expect(app.shows(id + " safe 348x708")).toBe(true);
  expect(app.shows(id + " margin 332x692")).toBe(true);
  expect(app.shows(id + " clamped 0x0")).toBe(true);
  if (id === "surface") {
    expect(app.shows("surface none false")).toBe(true);
    await app.press("id:surface-resize");
    expect(app.shows("surface sent false")).toBe(true);
  }
  await app.setViewport(760, 360);
  await app.waitFor(id + " 760x360 landscape");
  expect(app.shows(id + " direct 760x360")).toBe(true);
  expect(app.shows(id + " safe 748x308")).toBe(true);
  if (app.shows("ios") || app.shows("android")) expect(app.shows("surface viewport 760x360")).toBe(true);
  await app.setViewport(480, 480);
  await app.waitFor(id + " 480x480 square");
});

test("screen dimensions and window dimensions have independent sources", async () => {
  const app = await open("./window-info.fixture.tsx", { platform: "windows", width: 900, height: 640 });
  const id = app.shows("Child") ? "main" : "surface";
  await app.waitFor(id + " 900x640 landscape");
  const screen = app.texts().find(text => text.startsWith(id + " screen "))!.split(" ")[2];
  const source = id === "main" ? "display" : "browser";
  expect(app.shows(id + " " + source + " " + screen)).toBe(true);
  await app.setViewport(560, 640);
  await app.waitFor(id + " 560x640 portrait");
  expect(app.shows(id + " screen " + screen)).toBe(true);
});

test("device metrics use the actual surface when the host supplies no display", async () => {
  const app = await open("./window-info.fixture.tsx");
  const id = app.shows("Child") ? "main" : "surface";
  const direct = app.texts().find(text => text.startsWith(id + " direct "))!.split(" ")[2];
  const [width, height] = direct.split("x").map(Number);
  expect(width).toBeGreaterThan(0);
  expect(height).toBeGreaterThan(0);
  if (app.shows("ios") || app.shows("android")) {
    expect(app.shows("surface viewport " + direct)).toBe(true);
    expect(app.shows("surface screen " + direct)).toBe(true);
    expect(app.shows("surface none false")).toBe(true);
  }
});

test("a child window can resize one dimension independently and rejects invalid sizes", async () => {
  const app = await open("./window-info.fixture.tsx", { platform: "windows", width: 900, height: 640 });
  if (!app.shows("Child")) return;
  await app.press("Child");
  await app.waitFor("child 400x350 landscape");
  expect(app.shows("child direct 400x350")).toBe(true);
  expect(app.shows("child normal true")).toBe(true);
  await app.press("id:child-invalid");
  expect(app.shows("child sent false")).toBe(true);
  expect(app.shows("child 400x350 landscape")).toBe(true);
  await app.press("id:child-resize");
  await app.waitFor("child 520x350 landscape");
  expect(app.shows("child sent true")).toBe(true);
  expect(app.shows("child direct 520x350")).toBe(true);
  expect(app.shows("child margin 504x334")).toBe(true);
  expect(app.shows("main 900x640 landscape")).toBe(true);
});
