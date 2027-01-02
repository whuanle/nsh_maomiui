import { expect, open, test } from "nsh/test";

test("loading replaces children with one busy placeholder and supports reloading", async () => {
  const app = await open("./skeletons.fixture.tsx", { reducedMotion: false });
  expect(app.accessibility("id:orders")?.busy).toBe(true);
  expect(app.accessibility("id:orders")?.role).toBe("progressbar");
  expect(app.accessibility("id:orders")?.label).toBe("Fetching orders");
  expect(app.shows("Orders ready")).toBe(false);
  await app.press("id:toggle");
  expect(app.shows("id:orders")).toBe(false);
  expect(app.shows("Orders ready")).toBe(true);
  await app.press("id:toggle");
  expect(app.shows("id:orders")).toBe(true);
  expect(app.shows("Orders ready")).toBe(false);
});

test("paused skeletons follow the container, row count, header and explicit height", async () => {
  const app = await open("./skeletons.fixture.tsx", { reducedMotion: true });
  expect(app.layout("id:orders")?.width).toBe(400);
  expect(app.layout("id:orders")?.height).toBe(168);
  expect(app.layout("id:contacts")?.height).toBe(128);
  expect(app.layout("id:article")?.height).toBe(120);
  await app.press("id:layout");
  expect(app.layout("id:orders")?.height).toBe(84);
  expect(app.layout("id:contacts")?.width).toBe(240);
  expect(app.layout("id:article")?.height).toBe(120);
});
