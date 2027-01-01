import { expect, test } from "nsh/test";
import { createTransferQueue, type TransferWork } from "maomi-ui-designs/desktop";

function barrier() {
  let resolve!: () => void;
  const wait = new Promise<void>(done => { resolve = done; });
  return { resolve, wait };
}

test("pause and resume do not duplicate work and cancellation wakes blocked checkpoints", async () => {
  const queue = createTransferQueue({ concurrency: 1 });
  const gate = barrier();
  let runs = 0;
  const first = queue.enqueue({ name: "a", total: 10, run: async work => {
    runs++;
    work.report(2);
    await gate.wait;
    await work.checkpoint();
    work.report(6);
  } });
  const second = queue.enqueue({ name: "b", total: 5, run: async work => { work.report(5); } });
  expect(second.status()).toBe("queued");
  expect(queue.summary().queued).toBe(1);
  expect(queue.summary().remainingSeconds! > 0).toBe(true);
  expect(first.pause()).toBe(true);
  expect(first.pause()).toBe(false);
  expect(queue.summary().paused).toBe(1);
  expect(queue.summary().remainingSeconds).toBe(undefined);
  gate.resolve();
  await Promise.resolve();
  expect(first.bytes()).toBe(2);
  expect(first.resume()).toBe(true);
  expect(first.resume()).toBe(false);
  expect(first.pause()).toBe(true);
  await Promise.resolve();
  expect(queue.remove([first.id])).toBe(0);
  expect(first.cancel()).toBe(true);
  expect(first.cancel()).toBe(false);
  expect(first.retry()).toBe(false);
  expect((await first.done()).status).toBe("cancelled");
  expect((await second.done()).status).toBe("completed");
  expect(queue.summary().total).toBe(5);
  expect(queue.summary().cancelled).toBe(1);
  expect(queue.summary().bytes).toBe(5);
  expect(first.retry()).toBe(true);
  expect(first.retry()).toBe(false);
  expect((await first.done()).status).toBe("completed");
  expect(runs).toBe(2);
  expect(queue.summary().completed).toBe(2);
  queue.dispose();
});

test("only failed attempts restart, stale reports do not change new totals and undo preserves order", async () => {
  const queue = createTransferQueue();
  let stale!: TransferWork;
  const failed = queue.enqueue({ name: "a", total: 100, run: async current => {
    if (current.attempt === 1) {
      current.report(25);
      stale = current;
      throw new Error("disconnected");
    }
    current.report(5);
    stale.report(90);
    current.report(2);
    current.report(NaN);
  } });
  const ok = queue.enqueue({ name: "b", run: async current => { current.report(6); } });
  expect(queue.summary().total).toBe(undefined);
  expect(queue.summary().remainingSeconds).toBe(undefined);
  await Promise.all([failed.done(), ok.done()]);
  expect(queue.summary().failed).toBe(1);
  expect(queue.retryFailed()).toBe(1);
  expect(queue.retryFailed()).toBe(0);
  expect(failed.bytes()).toBe(5);
  await failed.done();
  expect(queue.summary().bytes).toBe(106);
  expect(ok.attempt()).toBe(1);
  expect(queue.move(ok.id, failed.id)).toBe(true);
  expect(queue.remove([failed.id, ok.id])).toBe(2);
  expect(queue.undo()).toBe(true);
  expect(queue.entries().map(item => item.id)).toEqual([ok.id, failed.id]);
  expect(queue.undo()).toBe(false);
  queue.dispose();
});

test("unmount aborts paused and queued work, suppresses completion, and rejects invalid inputs", async () => {
  let callbacks = 0;
  const queue = createTransferQueue({ concurrency: 1, onFinish: () => { callbacks++; } });
  const work = async (work: TransferWork) => { await Promise.resolve(); await work.checkpoint(); };
  expect(() => queue.enqueue({ name: "bad", total: -1, run: work })).toThrow("Invalid");
  const first = queue.enqueue({ name: "one", total: 20, run: work });
  const second = queue.enqueue({ name: "two", total: 30, run: work });
  first.pause();
  await Promise.resolve();
  queue.dispose();
  queue.dispose();
  for (const entry of [first, second]) {
    expect((await entry.done()).status).toBe("cancelled");
    expect(entry.retry()).toBe(false);
  }
  expect(callbacks).toBe(0);
  expect(queue.entries().length).toBe(0);
});
