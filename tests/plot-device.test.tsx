import { expect, open, test } from "nsh/test";

async function control() {
  const app = await open("../cases/plot-studio-case.tsx", { width: 1120, height: 830, platform: "windows", reducedMotion: true });
  await app.press("id:plot-tab-monitor");
  await app.press("id:plot-pause");
  await app.press("id:plot-control-open");
  await app.waitFor("id:plot-submit");
  return app;
}

test("device simulation needs permission and confirmation and never treats a request as a reading", async () => {
  const app = await control();
  const readback = () => app.accessibility("id:plot-readback")?.label;
  expect(readback()).toBe("最近回读 · MB/s · 46");
  await app.press("id:plot-permission");
  await app.press("id:plot-submit");
  await app.waitFor("id:plot-response-denied");
  await app.press("id:plot-permission");
  await app.press("id:plot-submit");
  await app.waitFor("id:plot-response-confirmation");
  expect(app.enabled("id:plot-submit")).toBe(false);
  await app.press("id:plot-cancel");
  await app.waitFor("id:plot-response-cancelled");
  expect(readback()).toBe("最近回读 · MB/s · 46");
  await app.press("id:plot-submit");
  await app.press("id:plot-confirm");
  await app.waitFor("id:plot-response-accepted");
  expect(readback()).toBe("最近回读 · MB/s · 54");
  await app.press("id:plot-outage");
  expect(app.enabled("id:plot-submit")).toBe(false);
  await app.press("id:plot-outage");
  await app.press("id:plot-submit");
  await app.press("id:plot-outage");
  await app.waitFor("id:plot-response-offline");
  expect(readback()).toBe("最近回读 · MB/s · 54");
}, 45000);

test("a rejected, expired or different setting stays distinguishable after retry", async () => {
  const app = await control();
  for (const result of ["rejected", "timeout", "mismatch", "accepted"]) {
    await app.press("id:plot-outcome-" + result);
    await app.press("id:plot-submit");
    await app.press("id:plot-confirm");
    await app.waitFor("id:plot-response-" + result);
    expect(app.accessibility("id:plot-readback")?.label).toBe("最近回读 · MB/s · " +
      (result === "accepted" ? "54" : result === "mismatch" ? "57" : "46"));
  }
  await app.press("id:plot-tab-sales");
  expect(app.count("id:plot-control")).toBe(0);
}, 50000);

test("the telemetry legend preserves at least one channel and packet diagnostics retain outage bounds", async () => {
  const app = await control();
  await app.press("id:plot-control-open");
  await app.press("id:plot-rx");
  expect(app.enabled("id:plot-tx")).toBe(false);
  await app.press("id:plot-rx");
  await app.press("id:plot-outage");
  await app.wait(500);
  await app.press("id:plot-outage");
  await app.press("id:plot-duplicate");
  await app.press("id:plot-invalid");
  await app.waitFor("text:/^重复 \\/ 无效 \\/ 覆盖 1 \\/ 1/");
  await app.press("id:plot-gap-seek-0");
  await app.waitFor("id:plot-gaps");
  await app.press("id:plot-export-gaps-toggle");
  await app.waitFor("id:plot-export-gaps-text");
  expect(app.texts().join("\n").includes('"offline",')).toBe(true);
}, 45000);
