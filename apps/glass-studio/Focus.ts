import { batch, computed, effect, lifecycle, signal, untracked } from "nsh";
import { usePersistentState, useWindowInfo } from "maomi-ui";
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

export const durations = [5, 25, 45];
export interface Task { id: number; title: string; date: string; minutes: number; done: boolean }
export interface Session { title: string; seconds: number; ended: number }
interface Timer { title: string; taskId: number | null; minutes: number; left: number; deadline: number | null }
interface Planner {
  nextId: number;
  tasks: Task[];
  history: Session[];
  timer: Timer;
  scene: string;
}

const pad = (n: number) => String(n).padStart(2, "0");
export function localDay(time = Date.now()) {
  const d = new Date(time);
  return [d.getFullYear(), pad(d.getMonth() + 1), pad(d.getDate())].join("-");
}
export function shiftDay(day: string, offset: number) {
  const [year, month, date] = day.split("-").map(Number);
  return localDay(new Date(year, month - 1, date + offset, 12).getTime());
}
export function dayTitle(day: string) {
  const [year, month, date] = day.split("-").map(Number);
  return month + "月" + date + "日  周" + "日一二三四五六"[new Date(year, month - 1, date).getDay()];
}
export function duration(seconds: number) {
  const minutes = Math.floor(seconds / 60);
  return [minutes ? minutes + " 分钟" : "", seconds % 60 || !minutes ? seconds % 60 + " 秒" : ""].filter(Boolean).join(" ");
}
export const timestamp = (time: number) => pad(new Date(time).getHours()) + ":" + pad(new Date(time).getMinutes());

function valid(value: unknown) {
  const state = value as Planner;
  const t = state?.timer;
  return Number.isSafeInteger(state?.nextId) && state.nextId > 0 && typeof state.scene === "string"
    && Array.isArray(state.tasks) && state.tasks.every(task => Number.isSafeInteger(task?.id) && task.id > 0 && task.id < state.nextId
      && typeof task.title === "string" && typeof task.done === "boolean" && durations.includes(task.minutes)
      && typeof task.date === "string" && /^\d{4}-\d\d-\d\d$/.test(task.date) && shiftDay(task.date, 0) === task.date)
    && new Set(state.tasks.map(task => task.id)).size === state.tasks.length
    && Array.isArray(state.history) && state.history.every(s => typeof s?.title === "string" && Number.isFinite(s.ended)
      && Number.isInteger(s.seconds) && s.seconds > 0)
    && typeof t?.title === "string" && durations.includes(t.minutes)
    && (t.taskId === null || state.tasks.some(task => task.id === t.taskId))
    && Number.isInteger(t.left) && t.left >= 0 && t.left <= t.minutes * 60
    && (t.deadline === null || Number.isFinite(t.deadline) && t.left > 0);
}

export function useFocus() {
  const state = usePersistentState<Planner>("maomi.glass.planner.v1", {
    nextId: 1, tasks: [], history: [], scene: scenes[0].id,
    timer: { title: "", taskId: null, minutes: 25, left: 1500, deadline: null },
  }, { validate: valid, debounce: 0 });
  const timer = computed(() => state.value().timer);
  const tasks = computed(() => state.value().tasks);
  const history = computed(() => state.value().history);
  const linked = computed(() => tasks().find(item => item.id === timer().taskId));
  const scene = computed(() => scenes.find(s => s.id === state.value().scene) ?? scenes[0]);
  const minutes = () => timer().minutes;
  const task = () => timer().title;
  const today = signal(localDay());
  const win = useWindowInfo();
  const global = useGlassWorkspace()!;
  const preset = () => global.enabled() ? global.preset() : "smoke";
  const opacity = () => global.enabled() ? global.opacity() : 51;
  const material = () => names[preset()] + "  ·  " + opacity() + "%";

  function save(item: Task) {
    const saved = { ...item, title: item.title.trim(), id: item.id || state.value().nextId };
    if (!saved.title) return;
    state.update(s => ({ ...s, nextId: item.id ? s.nextId : s.nextId + 1,
      tasks: item.id ? s.tasks.map(t => t.id === item.id ? saved : t) : [saved, ...s.tasks],
      timer: s.timer.taskId === saved.id ? { ...s.timer, title: saved.title } : s.timer }));
  }
  function remove(id: number) {
    state.update(s => ({ ...s, tasks: s.tasks.filter(t => t.id !== id),
      timer: s.timer.taskId === id ? { ...s.timer, taskId: null } : s.timer }));
  }
  function update(patch: Partial<Timer>) {
    state.update(s => ({ ...s, timer: { ...s.timer, ...patch } }));
  }

  // Persist a deadline, never a stream of ticks. Completion and its history row are one write.
  const now = signal(Date.now());
  const deadline = computed(() => timer().deadline);
  const running = () => deadline() !== null;
  function secondsLeft(time: number) {
    const t = timer();
    return t.deadline === null ? t.left : Math.max(0, Math.min(t.left, Math.ceil((t.deadline - time) / 1000)));
  }
  const remaining = computed(() => secondsLeft(now()));
  const active = () => running() || remaining() > 0 && remaining() < minutes() * 60;
  const elapsed = () => minutes() * 60 - remaining();
  function finish() {
    const time = Date.now();
    const t = timer();
    const seconds = t.minutes * 60 - secondsLeft(time);
    if (t.left === 0 || !seconds) return;
    const entry = { title: t.title.trim() || "自由专注", seconds, ended: Math.min(time, t.deadline ?? time) };
    state.update(s => ({ ...s, timer: { ...t, deadline: null, left: 0 }, history: [entry, ...s.history] }));
  }
  effect(() => {
    const end = deadline();
    const host = win.state;
    if (lifecycle() === "background" || host?.minimized) return;
    const tick = () => untracked(() => {
      const time = Date.now();
      today.set(localDay(time));
      if (end === null || deadline() !== end) return;
      now.set(time);
      if (time >= end) finish();
    });
    tick();
    const interval = setInterval(tick, end === null ? 30000 : 500);
    return () => clearInterval(interval);
  });
  function reset(length = minutes()) {
    update({ minutes: length, deadline: null, left: length * 60 });
  }
  function toggle() {
    const time = Date.now();
    if (running()) {
      const left = secondsLeft(time);
      if (!left) finish();
      else update({ deadline: null, left });
    } else {
      const left = remaining() || minutes() * 60;
      batch(() => {
        now.set(time);
        update({ left, deadline: time + left * 1000 });
      });
    }
  }
  function start(item: Task) {
    const time = Date.now();
    batch(() => {
      now.set(time);
      update({ minutes: item.minutes, title: item.title, taskId: item.id, left: item.minutes * 60,
        deadline: time + item.minutes * 60000 });
    });
  }
  const time = () => pad(Math.floor(remaining() / 60)) + ":" + pad(remaining() % 60);
  const status = () => !remaining() ? "已记录" : running() ? "专注中" : active() ? "已暂停" : "专注计时";
  return { state, scene, chooseScene: (id: string) => state.update(s => ({ ...s, scene: id })),
    tasks, save, remove, history, linked, today, minutes, task, changeTitle: (title: string) => update({ title, taskId: null }),
    remaining, active, elapsed, running, status, time, reset, toggle, finish, start, preset, opacity, material, global };
}

export type Focus = ReturnType<typeof useFocus>;
