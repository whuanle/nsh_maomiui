// Entry for a portable distribution. No shell, development CLI or process capability.
import { mount, platform, signal } from "nsh";
import { Application, FileDialog, openPath } from "nsh/desktop";
import { Studio } from "./Studio";
import type { Demo } from "./catalog";

mount(() => {
  const notice = signal("");
  let directory: string | undefined;
  let opening = false;
  async function launch(demo: Demo) {
    if (opening) return;
    opening = true;
    notice.set("");
    try {
      // The grant from the system chooser lasts for this session only.
      if (!directory) {
        const selected = await FileDialog.openFolder({
          title: "请选择解压后的 Maomi Studio 目录，包含全部案例",
          buttonLabel: "使用此目录",
        });
        if (!selected) return;
        directory = selected;
      }
      const entry = platform.os === "windows" ? demo.name + "/" + demo.name + ".exe" : demo.name + ".app";
      await openPath(directory + "/" + entry);
    } catch {
      directory = undefined;
      notice.set("无法打开 " + demo.name + "。请重新选择包含所有案例的解压目录，或直接双击应用。");
    } finally { opening = false; }
  }
  return <Studio launch={launch} notice={notice()} quit={() => Application.quit()} />;
});
