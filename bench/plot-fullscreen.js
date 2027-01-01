// Run against cases/plot-studio-case.tsx in the native desktop test runner.
await app.press("id:plot-tab-wall");
await app.press("id:plot-wall-pause");
const width = () => app.layout("id:plot-wall-wave").width;
const before = width();
await app.press("id:plot-fullscreen");
await app.waitFor("退出全屏");
await app.wait(1000);
const full = width();
await app.press("id:plot-fullscreen");
await app.waitFor("全屏");
await app.wait(1000);
const restored = width();
console.log("Plot wall width", { before, full, restored });
if (!(full > before && Math.abs(before - restored) <= 1)) throw new Error("Expected a wider desktop and the restored chart width");
if (!app.shows("继续模拟")) throw new Error("The wall lost its paused state");
