import { expect, open, test } from "nsh/test";

test("panel, title and extension classes remain reactive through status changes", async () => {
  const app = await open("./surfaces.fixture.tsx", { platform: "windows", width: 960, height: 760 });
  const background = (id: string) => app.viewStyle("id:" + id)?.backgroundColor;
  expect(app.spanStyle("text:Archive").color).toBe("#663399ff");
  expect(background("side")).toBe("#e8f3f3ff");
  expect(background("changes")).toBe("#eeddeeff");
  expect(background("notes")).toBe("#99aabbff");
  const left = app.layout("id:folder")!.x;
  await app.type("id:doc", "Updated");
  const draft = app.value("id:doc");
  expect(draft).toContain("Updated");
  await app.press("Customize");
  expect(background("title")).toBe("#ffeebbff");
  expect(background("side")).toBe("#aabbccff");
  expect(app.layout("id:folder")!.x - left).toBe(16);
  expect(background("doc")).toBe("#aaeeccff");
  expect(app.value("id:doc")).toBe(draft);
  expect(background("plot")).toBe("#abcdeeff");
  expect(app.spanStyle("text:Fetching").color).toBe("#1155aaff");
  await app.press("Customize");
  expect(app.accessibility("id:plot")?.name).toBe("One");
});
