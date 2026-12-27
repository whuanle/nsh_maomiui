import { expect, open, test } from "nsh/test";
import { createTaskCenter, type TaskContext } from "../src/framework/runtime/async-tasks";

test("a cancelled worker keeps its slot until settled and a cancelled queue entry never starts", async () => {
  expect(() => createTaskCenter({ concurrency: 0 })).toThrow("positive integer");
  const center = createTaskCenter({ concurrency: 1 });
  const starts: string[] = [];
  let complete!: () => void;
  let context!: TaskContext;
  const first = center.run("one", async current => {
    starts.push("one");
    context = current;
    current.reportProgress(40);
    await new Promise<void>(resolve => { complete = resolve; });
    return "late result";
  });
  const second = center.run("two", () => starts.push("two"));
  const third = center.run("three", () => starts.push("three"));
  expect(second.cancel()).toBe(true);
  expect(second.cancel()).toBe(false);
  expect(await second.done()).toEqual({ status: "cancelled" });
  expect(first.cancel()).toBe(true);
  expect(first.retry()).toBe(false);
  expect(context.signal.aborted).toBe(true);
  context.reportProgress(90);
  expect(first.progress()).toBe(40);
  expect(first.status()).toBe("cancelling");
  expect(third.status()).toBe("queued");
  complete();
  expect(await first.done()).toEqual({ status: "cancelled" });
  expect(await third.done()).toEqual({ status: "completed", value: 2 });
  expect(starts).toEqual(["one", "three"]);
  expect(third.progress()).toBe(100);
  expect(third.dismiss()).toBe(true);
  expect(center.tasks().length).toBe(2);
});

test("retry creates an independent attempt and ignores progress from a previous failure", async () => {
  const center = createTaskCenter();
  let old!: TaskContext;
  const task = center.run("export", current => {
    if (current.attempt === 1) {
      old = current;
      throw new Error("offline");
    }
    current.reportProgress(-1);
    old.reportProgress(75);
    current.reportProgress(NaN);
    return 42;
  });
  const failed = task.done();
  expect((await failed).status).toBe("failed");
  expect(String(task.error())).toBe("Error: offline");
  expect(task.retry()).toBe(true);
  expect(task.retry()).toBe(false);
  expect(task.error()).toBe(undefined);
  expect(task.progress()).toBe(0);
  expect(await task.done()).toEqual({ status: "completed", value: 42 });
  expect((await failed).status).toBe("failed");
  expect(task.attempt()).toBe(2);
  expect(task.retry()).toBe(false);
});

test("disposing an owner aborts running workers and disables queued tasks and retry", async () => {
  const center = createTaskCenter({ concurrency: 1 });
  const running = center.run("sync", ({ signal }) =>
    new Promise<void>(resolve => signal.addEventListener("abort", () => resolve())));
  const waiting = center.run("queued", () => 1);
  center.dispose();
  center.dispose();
  expect(await running.done()).toEqual({ status: "cancelled" });
  expect(await waiting.done()).toEqual({ status: "cancelled" });
  expect(waiting.retry()).toBe(false);
  expect(center.tasks().length).toBe(0);
  expect(() => center.run("late", () => 1)).toThrow("disposed");
});

test("boundaries recover a failed listener and a rejected resource without replacing sibling state", async () => {
  const app = await open("./async-tasks.fixture.tsx", { width: 720, height: 740 });
  await app.waitFor("Loading failed. Try again.");
  await app.press("Count 0");
  for (const label of ["Throw", "Fail", "Reject"]) {
    await app.press(label);
    await app.waitFor("Recover");
    await app.press("Recover");
    await app.waitFor(label);
  }
  await app.press("Retry");
  await app.waitFor("Finish");
  await app.press("Finish");
  await app.waitFor("Invoice 1042");
  expect(app.shows("Count 1")).toBe(true);
});

test("task center view can retry, cancel, complete and clear a job", async () => {
  const app = await open("./async-tasks.fixture.tsx", { width: 720, height: 740 });
  await app.press("Submit");
  await app.waitFor("Error: invalid location");
  await app.press("Retry Export");
  await app.waitFor("25%");
  await app.press("Cancel Export");
  await app.waitFor("Cancelled");
  await app.press("Retry Export");
  await app.waitFor("Completed");
  await app.press("Dismiss Export");
  await app.waitFor("No tasks");
});
