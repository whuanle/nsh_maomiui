import { cleanup, mount, signal } from "nsh";
import { Application } from "nsh/desktop";
import process from "process";
import type { Demo } from "./catalog";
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
    if (!root) return notice.set("请在仓库根目录执行下方启动命令。");
    try {
      const child = process.spawn("nsh", ["run", root + "/" + demo.entry]);
      children.set(demo.id, child);
      running.set([...children.keys()]);
      notice.set("");
      child.on("exit", result => {
        child.dispose();
        children.delete(demo.id);
        running.set([...children.keys()]);
        notice.set(result.code === 0 ? "" : demo.name + " 已退出，请从仓库根目录单独运行查看详情。");
      });
    } catch { notice.set("无法启动，请检查 NSH 是否在 PATH 中。"); }
  }
  return <Studio launch={launch} running={running()} notice={notice()} quit={quit} />;
});
