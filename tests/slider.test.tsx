import { expect, open, test } from "nsh/test";

test("range handles expose separate values and a vertical drag commits the displayed step", async () => {
  const app = await open("./slider.fixture.tsx", { platform: "windows", width: 440, height: 480 });
  const lower = "role:adjustable[Lower]";
  const upper = "role:adjustable[Upper]";
  expect(app.accessibility(lower)?.value).toBe("20");
  expect(app.accessibility(upper)?.value).toBe("50");
  await app.drag(upper, { x: 80 });
  expect(app.shows("Range 20-70")).toBe(true);
  expect(app.shows("End 20,70")).toBe(true);
  expect(app.accessibility(lower)?.value).toBe("20");
  expect(app.accessibility(upper)?.value).toBe("70");
  await app.drag(lower, { x: 40 });
  expect(app.shows("Range 30-70")).toBe(true);
  expect(app.shows("End 30,70")).toBe(true);
  expect(app.accessibility(lower)?.value).toBe("30");
  expect(app.accessibility(upper)?.value).toBe("70");
  await app.drag("role:adjustable[Volume]", { y: -48 });
  expect(app.shows("Volume 8")).toBe(true);
  expect(app.shows("End 8")).toBe(true);
  expect(app.accessibility("role:adjustable[Volume]")?.value).toBe("8");
});
