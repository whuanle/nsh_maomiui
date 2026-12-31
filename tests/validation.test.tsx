import { expect, open, test } from "nsh/test";
import { createForm, type FormFailure } from "../src/framework/ui/forms/validation";

const desktop = { width: 620, height: 820 };

test("named controls collect values, warn, reject, focus, reset and unregister", async () => {
  const app = await open("./validation.fixture.tsx", desktop);
  expect(app.shows("Work address")).toBe(true);
  await app.press("Send");
  expect(app.shows("Missing email")).toBe(true);
  expect(app.shows("Check terms")).toBe(true);
  expect(app.shows("failed email/ok")).toBe(true);
  expect(app.shows("Optional note")).toBe(true);
  await app.keyboard.press("x");
  expect(app.value("id:email")).toBe("x");
  await app.press("Fill");
  expect(app.value("id:email")).toBe("a@b.cc");
  expect(app.shows("Missing email")).toBe(false);
  await app.press("id:ok");
  await app.press("Send");
  expect(app.shows("saved a@b.cc/3/true")).toBe(true);
  await app.press("Reset");
  expect(app.value("id:email")).toBe("");
  expect(app.shows("Optional note")).toBe(false);
  await app.press("Hide");
  await app.press("Send");
  expect(app.shows("Optional note")).toBe(false);
  expect(app.shows("failed email/ok")).toBe(true);
});

test("blur waits for focus to leave and independent inputs validate while typing", async () => {
  const app = await open("./validation.fixture.tsx", desktop);
  await app.type("id:email", "x");
  expect(app.shows("Bad email")).toBe(false);
  expect(app.shows("changes 1")).toBe(true);
  await app.type("id:single", "a");
  expect(app.shows("Bad email")).toBe(true);
  expect(app.shows("Short")).toBe(true);
  await app.keyboard.press("enter");
  expect(app.shows("accepted a")).toBe(false);
  // AppKit selects existing text on refocus. Collapse that selection before
  // appending, so the test exercises the same draft on every platform.
  expect(app.value("id:single")).toBe("a");
  await app.type("id:single", "");
  for (const key of ["right", "b", "c"]) await app.keyboard.press(key);
  expect(app.value("id:single")).toBe("abc");
  expect(app.shows("Short")).toBe(false);
  await app.keyboard.press("enter");
  expect(app.shows("accepted abc")).toBe(true);
});

test("only current async validators may write errors or complete a submit", async () => {
  const form = createForm({ user: "old" });
  let finish = 0;
  let release!: (value: string) => void;
  form.connect({ onFinish: () => { finish++; } });
  form.registerField("user", { rules: [{ validator: value =>
    value === "old" ? new Promise<string>(resolve => { release = resolve; }) : true }] });
  const pending = form.submit();
  expect(form.isFieldValidating("user")).toBe(true);
  await form.submit();
  form.change("user", "new");
  await form.validateFields();
  await pending;
  release("Unavailable");
  expect(finish).toBe(0);
  expect(form.getFieldError("user")).toEqual([]);
  await form.submit();
  expect(finish).toBe(1);
});

test("rules, partial validation, dependencies, reset and clear", async () => {
  const form = createForm({ code: "📦A", confirm: "📦A", date: "bad", amount: 0 });
  form.registerField("code", { rules: [{ required: true, len: 2, pattern: /A/g }] });
  form.registerField("confirm", { dependencies: ["code"], rules: [
    { validator: async (value, values) => value === values.code || "Mismatch" },
  ] });
  form.registerField("date", { rules: [{ type: "url", message: "Bad URL" }] });
  form.registerField("amount", { rules: [{ required: true, type: "integer", min: 0, max: 3 }] });
  expect(await form.validateFields(["code", "confirm"])).toEqual({ code: "📦A", confirm: "📦A" });
  form.setFieldsValue({ code: "BA" });
  await form.validateFields(["code", "amount"]);
  expect(form.getFieldError("confirm")).toEqual(["Mismatch"]);
  form.resetFields(["code"]);
  const error = await form.validateFields().catch(reason => reason as FormFailure);
  expect(error.errorFields).toEqual([{ name: "date", errors: ["Bad URL"] }]);
  form.clearValidate(["date"]);
  expect(form.getFieldError("date")).toEqual([]);
  form.setFieldsValue({ date: "https://example.com" });
  await form.validateFields();
});

test("reset aborts pending validation even when the remote service never responds", async () => {
  const form = createForm();
  let aborted = false;
  form.registerField("handle", { initialValue: "guest", rules: [{
    validator: (_, __, signal) => new Promise<void>(() => {
      signal.addEventListener("abort", () => { aborted = true; });
    }),
  }] });
  const pending = form.validateFields().catch(error => error as FormFailure);
  form.resetFields();
  expect(aborted).toBe(true);
  expect((await pending).outOfDate).toBe(true);
  expect(form.isFieldValidating("handle")).toBe(false);
});

test("empty values, warnings, server errors and submit callbacks", async () => {
  const form = createForm({ items: [], user: "  ", note: "", secret: "x" });
  const events: string[] = [];
  form.connect({ onFinish: () => { events.push("ok"); }, onInvalid: () => events.push("invalid"),
    onFinishFailed: failure => events.push(...failure.errorFields.map(field => field.name)) });
  form.registerField("items", { rules: [{ required: true, type: "array", min: 2 }] });
  form.registerField("user", { label: "账号", required: true, rules: [
    { validator: async value => { if (value === "admin") throw new Error("Taken"); } },
  ] });
  form.registerField("note", { rules: [{ required: true, warningOnly: true, message: "Consider a note" }] });
  form.registerField("secret", { anonymous: true, rules: [{ pattern: /x/ }] });
  await form.submit();
  expect(events).toEqual(["invalid", "items", "user"]);
  expect(form.getFieldError("user")).toEqual(["账号不能为空"]);
  expect(form.getFieldWarning("note")).toEqual(["Consider a note"]);
  form.setFieldsValue({ user: "admin", items: [0] });
  await form.submit();
  expect(form.getFieldError("user")).toEqual(["Taken"]);
  form.setFieldsValue({ user: "alice", items: [0, 1] });
  await form.submit();
  expect(events[events.length - 1]).toBe("ok");
  expect(form.getFieldsValue()).toEqual({ user: "alice", items: [0, 1], note: "" });
});

test("changing a dependency revalidates only fields already edited or checked", async () => {
  const form = createForm({ first: "a", second: "a" });
  let checks = 0;
  form.registerField("second", { dependencies: ["first"], rules: [
    { validator: (value, values) => { checks++; return value === values.first || "Mismatch"; } },
  ] });
  form.change("first", "b");
  expect(checks).toBe(0);
  form.change("second", "b");
  expect(checks).toBe(1);
  form.setFieldsValue({ first: "c" });
  expect(checks).toBe(2);
  await form.validateFields(["first"]);
  expect(form.getFieldError("second")).toEqual(["Mismatch"]);
});

test("selection, date, time, slider, switch, toggle, OTP, text area and files use one form", async () => {
  const app = await open("./validation-controls.fixture.tsx", { width: 620, height: 1100 });
  await app.press("Check");
  expect(app.shows("fail kind/date/enabled/tags/pin/note")).toBe(true);
  expect(app.shows("Attach receipts")).toBe(true);
  await app.press("Load");
  await app.press("id:enabled");
  await app.press("id:flag");
  await app.press("Beta");
  await app.type("id:note", "done");
  await app.press("Check");
  expect(app.shows("ok a/2026-12-27/12:30/5/true/true/b/2345/done")).toBe(true);
});
