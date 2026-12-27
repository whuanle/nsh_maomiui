import { expect, open, test } from "nsh/test";

// Only solid, opaque surfaces are compared. Native compositing and text
// antialiasing still need to be inspected in the screenshot matrix.
function luminance(color: string) {
  if (!/^#[a-f0-9]{6}ff$/i.test(color)) throw new Error("Expected opaque RGBA, got " + color);
  const [r, g, b] = [1, 3, 5].map(offset => {
    const c = parseInt(color.slice(offset, offset + 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

test("playground text retains contrast after live theme changes", async () => {
  const app = await open("../App.tsx", { platform: "windows", width: 1280, height: 800 });
  await app.press("id:nav-showcase");
  for (const label of ["深色", "高对比度", "浅色"]) {
    await app.press("id:playground-appearance");
    await app.press(label);
    const ratios: Record<string, number> = {};
    for (const [id, text] of [
      ["controls", "基础控件"],
      ["controls", "按 Tab 移动焦点，按空格执行操作。"],
      ["primary", "主要操作"],
      ["dialog-entry", "打开对话框"],
      ["disabled", "禁用操作"],
      ["composites", "请输入有效邮箱"],
    ]) {
      const surface = "id:playground-" + id;
      const style = app.viewStyle(surface);
      expect(style?.effectiveOpacity).toBe(1);
      const bg = luminance(style!.backgroundColor!);
      const fg = luminance(app.spanStyle(surface + " >> text:" + text).color);
      const ratio = (Math.max(bg, fg) + 0.05) / (Math.min(bg, fg) + 0.05);
      if (ratio < 4.5) throw new Error(label + " " + text + " contrast " + ratio);
      ratios[text] = Number(ratio.toFixed(2));
    }
    console.log(label, JSON.stringify(ratios));
  }
});

test("all button colors and variants remain legible on a card across theme changes", async () => {
  const app = await open("./button.fixture.tsx", { width: 800, height: 680 });
  for (const mode of ["light", "dark", "highContrast"]) {
    await app.press(mode);
    const card = app.viewStyle("id:card")!.backgroundColor!;
    let minimum = 21;
    for (const color of ["default", "primary", "danger", "red", "volcano", "orange", "gold", "yellow",
      "lime", "green", "cyan", "blue", "geekblue", "purple", "magenta", "pink"]) {
      // Yield between rows so native style queries fit the host's synchronous JS budget.
      await app.waitFor("id:" + color + "-solid");
      for (const variant of ["solid", "outlined", "dashed", "filled", "text", "link"]) {
        const id = "id:" + color + "-" + variant;
        const background = app.viewStyle(id)!.backgroundColor ?? card;
        const text = app.spanStyle(id + " >> text:" + variant);
        expect(text.underline).toBe(variant === "link");
        expect(background === card).toBe(variant !== "solid" && variant !== "filled");
        const bg = luminance(background);
        const fg = luminance(text.color);
        const ratio = (Math.max(bg, fg) + 0.05) / (Math.min(bg, fg) + 0.05);
        if (ratio < 4.5) throw new Error(mode + " " + id + " contrast " + ratio);
        minimum = Math.min(minimum, ratio);
      }
    }
    console.log(mode, "minimum button contrast", minimum.toFixed(2));
  }
});

test("explicit button options override each preset axis and stay reactive through loading", async () => {
  const app = await open("./button.fixture.tsx", { width: 800, height: 680 });
  const action = () => app.spanStyle("id:action >> text:Action");
  expect(action().color).toBe(app.spanStyle("id:danger-outlined >> text:outlined").color);
  expect(action().underline).toBe(false);
  await app.press("Change");
  expect(action().color).toBe(app.spanStyle("id:purple-link >> text:link").color);
  expect(action().underline).toBe(true);
  await app.press("id:action");
  expect(app.accessibility("id:action")?.busy).toBe(true);
  await expect(app.press("id:action")).rejects.toMatchObject({ code: "ERR_NSH_TEST_DISABLED" });
  await app.press("Change");
  await app.press("Reset");
  expect(action().underline).toBe(false);
  expect(action().color).toBe(app.spanStyle("id:danger-outlined >> text:outlined").color);
});
