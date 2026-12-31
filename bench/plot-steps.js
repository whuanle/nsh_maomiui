await app.setViewport(1120, 830);
for (const size of [10000, 100000, 1000000]) {
  await app.press("id:run-" + size);
  await app.wait(500);
}
for (const count of [8, 32]) {
  await app.press("id:run-" + count);
  await app.wait(10250);
  await app.press("id:run-0");
}
