import { expect, open, test } from "nsh/test";

test("keyboard opens the selected order and returns from discard confirmation to the editor", async () => {
  const desktop = { platform: "windows", width: 1280, height: 800 } as const;
  const target = await open("./order-editor.fixture.tsx", desktop);
  const mac = target.shows("macos");
  target.dispose();
  const app = await open("../App.tsx", desktop);
  const press = (key: string) => app.keyboard.press(key);
  // Title bar menu → page jump → sidebar toggle → sidebar tabs. History is empty.
  for (let i = 0; i < 4; i++) await press("tab");
  await press("down");
  await app.waitFor("role:cell[ORD-2026-1042]");
  expect(app.accessibility("id:nav-orders")?.selected).toBe(true);

  // Sidebar → search → status → reset → refresh → table.
  // AppKit also visits the four sortable column headers before the table.
  for (let i = 0; i < (mac ? 9 : 5); i++) await press("tab");
  await press("down");
  await app.waitFor("id:orders-edit");
  await press("enter");
  const customer = "id:order-editor-customer";
  await app.waitFor(customer);
  expect(app.value(customer)).toBe("Northwind Studio");
  await press("end");
  await press("backspace");
  // NSH Windows can activate the panel without focusing its first field.
  if (app.value(customer) === "Northwind Studio") {
    expect(app.windowIds()).toContain("order-editor");
    await press("tab");
    await press("end");
    await press("backspace");
  }
  expect(app.value(customer)).toBe("Northwind Studi");
  // End must not move the table behind the editor to its last row.
  expect(app.count("text:ORD-2026-1042")).toBe(2);
  await press("tab");
  await press("enter");
  await app.waitFor("role:alertdialog");
  for (const key of ["tab", "tab", "shift+tab", "shift+tab"]) {
    await press(key);
    expect(app.shows("role:alertdialog")).toBe(true);
  }
  await press("escape");
  await app.waitFor("role:alertdialog", { state: "gone" });
  expect(app.value(customer)).toBe("Northwind Studi");
  // Escape returns focus to Cancel. Enter must open the confirmation again.
  await press("enter");
  await app.waitFor("role:alertdialog");
  await press("escape");
  await app.waitFor("role:alertdialog", { state: "gone" });
  await press("tab");
  await press("enter");
  await app.waitFor("id:order-editor-window", { state: "gone" });
  await app.waitFor("role:cell[Northwind Studi]");
  // Save returns focus to the table, ready to edit the next order.
  await press("down");
  await press("enter");
  await app.waitFor(customer);
  expect(app.value(customer)).toBe("Harbor Systems");
});
