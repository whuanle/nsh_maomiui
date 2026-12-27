import { expect, open, test } from "nsh/test";

const start = () => open("./platform-injection.fixture.tsx", { platform: "windows", width: 660, height: 1100 });

test("notification probes, requests, delivery, withdrawal and press cleanup use one provider", async () => {
  const app = await start();
  await app.waitFor("prompt");
  await app.press("Send");
  await app.waitFor("result=default");
  await app.press("Allow");
  await app.waitFor("result=granted");
  await app.waitFor("available");
  await app.press("Send");
  await app.waitFor("result=submitted");
  await app.press("Press");
  await app.waitFor("pressed=test");
  await app.press("Close");
  await app.waitFor("press check check ask check show-test close-test");
  await app.press("Release");
  await app.waitFor("press check check ask check show-test close-test off");
});

test("injected picker cancellation and denial keep the old file, then a successful selection replaces it", async () => {
  const app = await start();
  for (const count of [1, 2]) {
    await app.press("id:pick");
    await app.waitFor("picks=" + count + " error=none");
    expect(app.shows("old.txt")).toBe(true);
  }
  await app.press("id:pick");
  await app.waitFor("picks=3 error=ERR_ACCESS_DENIED");
  expect(app.shows("old.txt")).toBe(true);
  await app.press("id:pick");
  await app.waitFor("new.txt");
  expect(app.shows("old.txt")).toBe(false);
});

test("persistent state observes the injected store and layout preferences write to it", async () => {
  const app = await start();
  await app.waitFor("note=loaded");
  await app.press("Sync");
  await app.waitFor("note=synced");
  await app.press("Save");
  await app.waitFor('note={"version":1,"value":"draft"}');
  await app.press("Toggle");
  await app.waitFor('maomi.panels.v1.test={"sizes":[90,null],"collapsed":[true,false]}');
});

test("the grid reads and writes the provider clipboard", async () => {
  const app = await start();
  await app.waitFor("Alice");
  await app.press("Alice");
  await app.press("Paste");
  await app.waitFor("edited=Jane,Rome");
  await app.press("Copy");
  await app.waitFor("copied=Alice");
});
