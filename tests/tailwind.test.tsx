import { expect, open, test } from "nsh/test";
import type { TailwindProps } from "../src/framework";

const example = () => open("./tailwind.fixture.tsx", { platform: "windows", width: 480, height: 780 });

test("Button utilities override defaults, react to classList and retain native states", async () => {
  const app = await example();
  const color = () => app.viewStyle("id:save")?.backgroundColor;
  expect(color()).toBe("#223344ff");
  expect(app.layout("id:save")?.height).toBe(52);
  expect(app.spanStyle("text:Save").color).toBe("#778899ff");
  expect(app.spanStyle("text:Save").fontWeight).toBe(700);
  await app.hover("id:save");
  expect(color()).toBe("#445566ff");
  await app.hover("Change");
  await app.press("Change");
  expect(color()).toBe("#112233ff");
  expect(app.layout("id:save")?.height).toBe(48);
  expect(app.spanStyle("text:Save").color).toBe("#abcdefff");
  await app.press("Change");
  expect(color()).toBe("#223344ff");
  expect(app.viewStyle("id:locked")?.backgroundColor).toBe("#554433ff");
  expect(app.enabled("id:locked")).toBe(false);
});

test("form surfaces, fields, labels and popup classes reach native nodes", async () => {
  const app = await example();
  expect(app.viewStyle("id:badge")?.backgroundColor).toBe("#337755ff");
  expect(app.spanStyle("text:Status").color).toBe("#ffffffff");
  expect(app.viewStyle("id:form")?.backgroundColor).toBe("#112200ff");
  expect(app.viewStyle("id:name")?.backgroundColor).toBe("#eeddaaff");
  expect(app.spanStyle("text:Name").color).toBe("#987654ff");
  expect(app.viewStyle("id:note")?.backgroundColor).toBe("#bbcceeff");
  expect(app.layout("id:note")?.height).toBe(60);
  expect(app.spanStyle("text:Enabled").color).toBe("#446688ff");
  expect(app.spanStyle("text:Apple").color).toBe("#226699ff");
  expect(app.viewStyle("id:tabs")?.backgroundColor).toBe("#654321ff");
  expect(app.spanStyle("text:First").color).toBe("#334455ff");
  await app.press("Show");
  await app.waitFor("text:Confirm");
  expect(app.layout("text:Confirm")?.x).toBe(90);
  expect(app.spanStyle("text:Confirm").color).toBe("#993311ff");
});

test("theme and content classes update without remounting a field", async () => {
  const app = await example();
  expect(app.viewStyle("id:scheme")?.backgroundColor).toBe("#123456ff");
  expect(app.layout("id:save")?.x).toBe(16);
  expect(app.viewStyle("id:custom")?.opacity).toBe(0.25);
  expect(app.viewStyle("id:default")?.opacity).toBe(0.5);
  await app.type("id:name", "Ada");
  await app.press("Change");
  expect(app.viewStyle("id:scheme")?.backgroundColor).toBe("#654321ff");
  expect(app.layout("id:save")?.x).toBe(32);
  expect(app.value("id:name")).toBe("Ada");
});

// Every component export must explicitly accept both optional keys.
type MissingUtilities<Library> = {
  [K in keyof Library]: K extends Capitalize<string> ? K extends `${string}Context` ? never :
    Library[K] extends (props: infer P) => unknown
      ? keyof TailwindProps extends keyof P ? TailwindProps extends Pick<P, keyof TailwindProps> ? never : K : K
      : never
    : never
}[keyof Library];
type RequireNone<T extends never> = T;
type CoreClasses = RequireNone<MissingUtilities<typeof import("../src/framework")>>;
type ExperimentalClasses = RequireNone<MissingUtilities<typeof import("../src/framework/experimental")>>;
type PlatformClasses = RequireNone<MissingUtilities<Pick<typeof import("../src/framework/platform"),
  "CustomWindow" | "WindowTitleBar" | "WindowAdapter" | "PlatformGate" | "Canvas">>>;

type ExtensionClasses = RequireNone<MissingUtilities<
  typeof import("../src/extensions/editor") & typeof import("../src/extensions/text-view") &
  typeof import("../src/extensions/emoji") & typeof import("../src/extensions/video") &
  typeof import("../src/extensions/webview") & typeof import("../src/extensions/terminal") &
  Pick<typeof import("../src/extensions/plot"), "Plot" | "Bar" | "PlotAxis"> &
  Pick<typeof import("../src/extensions/rich-editor"), "RichEditor"> &
  Pick<typeof import("../src/extensions/shader"), "Shader">
>>;
