// launch.mjs copies this suite under .nsh for explicit --profile runs only.
import { expect, open, test } from "nsh/test";

const start = () => open("../App.tsx", { network: "live", width: 960, height: 850 });

test("switch sources and audio tracks, then stop and reopen", async () => {
  const app = await start();
  await app.wait(600);
  const paused = () => app.waitFor("text:/已暂停|Paused/");
  const playing = () => app.waitFor("text:/播放中|Playing/");
  for (let cycle = 1; cycle <= 10; cycle++) {
    await app.press("id:media-sample-0");
    await app.waitFor("id:media-audio-2");
    await paused();
    await app.press("id:media-play");
    await playing();
    await app.press("id:media-audio-2");
    await app.waitFor("id:media-audio-1");
    await playing();
    await app.press("id:media-sample-1");
    await app.waitFor("AUDIO");
    await paused();
    await app.press("id:media-play");
    await playing();
    await app.press("id:media-sample-3");
    await paused();
    await app.press("id:media-play");
    await playing();
    await app.wait(360);
    await app.press("id:media-stop");
    expect(app.shows("id:media-video")).toBe(false);
    console.log("CYCLE", cycle);
  }
  await app.wait(2300);
}, 120000);

test("continuous playback", async () => {
  const app = await start();
  await app.wait(600);
  await app.press("id:media-sample-5");
  await app.waitFor("text:/已暂停|Paused/");
  const seconds = (part = 0) => {
    const [minutes, seconds] = app.texts("id:media-time")[0].split(" / ")[part].split(":");
    return Number(minutes) * 60 + Number(seconds);
  };
  await app.press("id:media-play");
  await app.waitFor("text:/播放中|Playing/");
  const target = Math.round((seconds(1) - 12) / 60) * 60;
  expect(target >= 180 && target <= 10800).toBe(true);
  console.log("TARGET_SECONDS", target);
  const startMs = Date.now();
  let last = seconds();
  let stationary = 0;
  let buffering = 0;
  for (let sample = 1; sample <= target / 2; sample++) {
    await app.wait(Math.max(1, startMs + sample * 2000 - Date.now()));
    const current = seconds();
    if (current === last) stationary++;
    if (app.shows("text:/缓冲中|Buffering/")) buffering++;
    if (sample % 10 === 0) console.log("CONTINUOUS", Date.now() - startMs, current, stationary, buffering);
    last = current;
  }
  expect(last >= target - 5).toBe(true);
  expect(stationary).toBe(0);
  expect(buffering).toBe(0);
  await app.press("id:media-stop");
  await app.wait(1500);
  expect(app.shows("id:media-video")).toBe(false);
}, 10900000);
