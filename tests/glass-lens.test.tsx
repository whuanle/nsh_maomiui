import { expect, open, test } from "nsh/test";
import { createGlassMaterial } from "maomi-ui-designs/glass";
import { glassRimWidth } from "../cases/glass-lens";

test("the adaptive glass perimeter leaves small, thin or highly transparent surfaces intact", () => {
  const dense = createGlassMaterial("mist", {
    radius: 24, refraction: 36, dispersion: 3, blur: 12, fillOpacity: .6,
  });
  expect(glassRimWidth(dense, 960, 590)).toBe(52);
  expect(glassRimWidth(dense, 600, 400)).toBe(0);
  expect(glassRimWidth(dense, 1800, 156)).toBe(0);
  expect(glassRimWidth({ ...dense, fillOpacity: .49 }, 960, 590)).toBe(0);
  expect(glassRimWidth({ ...dense, saturation: 1.4 }, 960, 590)).toBe(0);
  expect(glassRimWidth({ ...dense, blur: 32 }, 960, 590)).toBe(0);
  expect(glassRimWidth({ ...dense, radius: 60 }, 960, 590)).toBe(73);
});

test("adaptive sampling tracks layout and material while the foreground remains interactive", async () => {
  const app = await open("./glass-lens.fixture.tsx", { width: 900, height: 620, reducedMotion: true });
  if (app.shows("No renderer")) return;
  await app.waitFor("id:glass-lens");
  expect(app.shows("id:glass-lens-fill")).toBe(false);
  await app.press("Quality");
  await app.waitFor("id:glass-lens-fill");
  await app.press("Size");
  await app.waitFor("id:glass-lens-fill", { state: "gone" });
  await app.press("Size");
  await app.waitFor("id:glass-lens-fill");
  await app.press("Tint");
  await app.waitFor("id:glass-lens-fill", { state: "gone" });
  await app.press("Tint");
  await app.waitFor("id:glass-lens-fill");
  await app.press("id:glass-hit");
  await app.waitFor("id:glass-lens-fill", { state: "gone" });
  expect(app.shows("id:glass-lens")).toBe(true);
});
