import { expect, open, test } from "nsh/test";

test("Tooltip mounts a wrapped child once and supports direct attachment", async () => {
  const app = await open("./tooltip.fixture.tsx", { platform: "windows", width: 480, height: 320 });
  expect(app.texts()).toContain("mounts: 1");
  await app.hover("id:wrapped");
  await app.waitFor("Wrapped hint");
  await app.hover("id:direct");
  await app.waitFor("Direct hint");
  expect(app.shows("Wrapped hint")).toBe(false);
  expect(app.texts()).toContain("mounts: 1");
});
