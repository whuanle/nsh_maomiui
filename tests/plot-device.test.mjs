import { test } from "node:test";
import assert from "node:assert/strict";
import { confirmDeviceRequest, resolveDeviceRequest, startDeviceRequest } from "../cases/plot-device.ts";

const idle = { id: 0, phase: "idle", readback: 46, target: 54, deadline: 0 };

test("device permission, connectivity and operator confirmation precede dispatch", () => {
  assert.equal(startDeviceRequest(idle, 54, true, false).phase, "denied");
  assert.throws(() => startDeviceRequest(idle, Infinity, true, true), RangeError);
  const action = startDeviceRequest(idle, 54, true, true);
  assert.equal(action.phase, "confirmation");
  assert.equal(confirmDeviceRequest(action, false, true, 100).phase, "offline");
  assert.equal(confirmDeviceRequest(action, true, false, 100).phase, "denied");
  assert.equal(resolveDeviceRequest(action, action.id, 200, 54), action);
});

test("only a timely, matching device response verifies a setting, and stale requests cannot overwrite it", () => {
  const sent = confirmDeviceRequest(startDeviceRequest(idle, 54, true, true), true, true, 500);
  assert.equal(sent.readback, 46);
  assert.equal(startDeviceRequest(sent, 42, true, true), sent);
  assert.equal(confirmDeviceRequest(sent, true, true, 1000), sent);
  assert.equal(resolveDeviceRequest(sent, sent.id, 700, NaN), sent);
  assert.equal(resolveDeviceRequest(sent, sent.id, 700, 54).phase, "accepted");
  const wrong = resolveDeviceRequest(sent, sent.id, 700, 51);
  assert.equal(wrong.readback, 51);
  assert.equal(wrong.phase, "mismatch");
  assert.equal(resolveDeviceRequest(sent, sent.id, 700, "reject").readback, 46);
  const timeout = resolveDeviceRequest(sent, sent.id, sent.deadline, 54);
  assert.equal(timeout.phase, "timeout");
  assert.equal(timeout.readback, 46);
  const retry = confirmDeviceRequest(startDeviceRequest(timeout, 60, true, true), true, true, 2100);
  assert.equal(resolveDeviceRequest(retry, sent.id, 2200, 54), retry);
  assert.equal(resolveDeviceRequest(retry, retry.id, 2200, 60).readback, 60);
});
