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
