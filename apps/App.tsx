import { cleanup, mount, signal } from "nsh";
import { Application } from "nsh/desktop";
import process from "process";
import type { Demo } from "./catalog";
import { projects } from "./projects";
import { Studio } from "./Studio";

mount(() => {
  // NSH starts children in its private data directory. Resolve the fixed catalogue
  // entry from the developer's launch directory, never from the search field.
  const root = Application.launch().cwd.replace(/[/\\]apps[/\\]?$/i, "");
  const children = new Map<string, ReturnType<typeof process.spawn>>();
  const running = signal<string[]>([]);
  const notice = signal("");
  const quit = () => {
    if (!children.size) return Application.quit();
    Application.cancelQuitRequest();
    notice.set("请先退出正在运行的案例，保留未保存的修改。");
  };
  cleanup(Application.on("quitRequest", quit));
  function launch(demo: Demo) {
    if (children.has(demo.id)) return;
    if (!root) return notice.set("找不到应用所在的文件夹，请重新打开 Maomi Studio。");
    try {
      const child = process.spawn("nsh", ["run", root + "/" + projects[demo.id].entry]);
      children.set(demo.id, child);
      running.set([...children.keys()]);
      notice.set("");
      child.on("exit", result => {
        child.dispose();
        children.delete(demo.id);
        running.set([...children.keys()]);
        notice.set(result.code === 0 ? "" : demo.name + " 意外退出，请重新打开。");
      });
    } catch { notice.set("无法打开 " + demo.name + "，请检查应用文件是否完整。"); }
  }
  return <Studio launch={launch} running={running()} notice={notice()} quit={quit} />;
});
