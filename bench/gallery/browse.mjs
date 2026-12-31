import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

process.chdir(fileURLToPath(new URL("../../", import.meta.url)));
const target = { darwin: "macos", win32: "windows", linux: "linux" }[process.platform];
const commands = readFileSync("bench/gallery/browse.steps", "utf8");
mkdirSync(".nsh", { recursive: true });
const dir = mkdtempSync(".nsh/gallery-");
try {
  const file = dir + "/browse.test.tsx";
  writeFileSync(file, `
    import { open, test } from "nsh/test";
    test("Gallery unmounts each professional page and keeps the group on resize", async () => {
      const app = await open("../../Gallery.tsx", { width: 1250, height: 860 });
      ${commands}
    }, 120000);
  `);
  const run = spawnSync("nsh", ["test", "--target", target, "--headless", "--fps", "-v", file],
    { stdio: "inherit", timeout: 150000 });
  if (run.error) throw run.error;
  process.exitCode = run.status ?? 1;
} finally {
  rmSync(dir, { recursive: true, force: true });
}
