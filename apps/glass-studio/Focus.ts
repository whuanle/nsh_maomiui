import { batch, effect, lifecycle, signal } from "nsh";
import { useWindowInfo } from "maomi-ui";
import { useGlassWorkspace } from "../../cases/glass-studio";
import dawn from "./media/vista-0.jpg";
import night from "./media/vista-1.jpg";
import mist from "./media/vista-2.jpg";
import sunset from "./media/vista-3.jpg";

export const scenes = [
  { id: "dawn", label: "霞光湖畔", image: dawn,
    path: "M3 17h18M6 21h12M6 14a6 6 0 0 1 12 0M12 2v3M3 6l2 2m16-2-2 2" },
  { id: "night", label: "极光长夜", image: night,
    path: "M20 15A9 9 0 0 1 9 3a9 9 0 1 0 11 12ZM16 4v5m-2.5-2.5h5" },
  { id: "mist", label: "青岚晨雾", image: mist,
    path: "M3 10l4-5 4 5 5-7 5 7M3 14h11m3 0h4M7 18h12M4 21h7" },
  { id: "sunset", label: "赤金山谷", image: sunset,
    path: "M3 15h18M5 19h8m3 0h3M6 15a6 6 0 0 1 12 0M12 3v3M4 6l1 1m15-1-1 1" },
];
const names = { liquid: "液态", mist: "冰雾", smoke: "烟晶", amber: "琥珀", prism: "幻彩" };

export function useFocus() {
  const scene = signal(scenes[0]);
  const minutes = signal(25);
  const task = signal("");
  const remaining = signal(minutes() * 60);
  const deadline = signal<number | null>(null);
  const win = useWindowInfo();
  const global = useGlassWorkspace()!;
  const preset = () => global.enabled() ? global.preset() : "smoke";
  const opacity = () => global.enabled() ? global.opacity() : 51;
  const material = () => names[preset()] + "  ·  " + opacity() + "%";

  // Recompute from the wall-clock deadline on wake, without accumulating timer drift.
  function sync(end: number) {
    const left = Math.max(0, Math.ceil((end - Date.now()) / 1000));
    remaining.set(left);
    if (!left) deadline.set(null);
  }
  effect(() => {
    const end = deadline();
    const host = win.state;
    if (end === null || lifecycle() === "background" || host && host.minimized) return;
    sync(end);
    const interval = setInterval(() => sync(end), 500);
    return () => clearInterval(interval);
  });
  function reset(length = minutes()) {
    batch(() => {
      deadline.set(null);
      minutes.set(length);
      remaining.set(length * 60);
    });
  }
  function toggle() {
    const end = deadline();
    if (end !== null) { sync(end); deadline.set(null); }
    else {
      if (!remaining()) reset();
      deadline.set(Date.now() + remaining() * 1000);
    }
  }
  const running = () => deadline() !== null;
  const time = () => [Math.floor(remaining() / 60), remaining() % 60].map(n => String(n).padStart(2, "0")).join(":");
  const status = () => !remaining() ? "计时结束" : running() ? "专注中" : remaining() === minutes() * 60 ? "专注计时" : "已暂停";
  return { scene, minutes, task, remaining, running, status, time, reset, toggle, preset, opacity, material, global };
}

export type Focus = ReturnType<typeof useFocus>;
