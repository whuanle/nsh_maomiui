import { cleanup, effect, keymap, signal, token } from "nsh";
import { ComposerPopup, type PopupLayer } from "./ComposerPopup";
import { spawn } from "process";
import { Text, View } from "maomi-ui";
import { SmallIcon, popupStyle } from "./GenerationControls";
import type { Workspace } from "./workspace";

type Status = "starting" | "listening" | "finishing" | "error" | null;
const errors: Record<string, string> = {
  microphone: "请在系统设置的隐私与安全性中允许麦克风。",
  speech: "请在系统设置的隐私与安全性中允许语音识别。",
  unsupported: "当前设备不支持本机中文听写。",
  unavailable: "本机中文听写暂不可用，请检查系统听写设置。",
  input: "未找到可用的麦克风。",
  empty: "没有听清，请再试一次。",
};

export function VoiceInput(p: { path: string; workspace: Workspace; layer: PopupLayer }) {
  const room = p.workspace.current;
  const state = signal<Status>(null);
  const words = signal("");
  let child: ReturnType<typeof spawn> | undefined;
  function cancel() {
    const current = child;
    child = undefined;
    current?.kill();
    state.set(null);
    words.set("");
  }
  function fail(reason: string) {
    cancel();
    words.set(errors[reason] ?? errors.unavailable);
    state.set("error");
  }
  function toggle() {
    if (state() === "finishing") return;
    if (state() === "starting") return cancel();
    if (state() === "listening") {
      try {
        state.set("finishing");
        child?.write("finish\n");
        child?.end();
      } catch { fail("unavailable"); }
      return;
    }
    if (room().view.busy() || room().archived()) return;
    const target = room().view.composer();
    state.set("starting");
    words.set("");
    try {
      const proc = child = spawn(p.path, [], { stdin: "pipe", lines: true, timeoutMs: 92000 });
      proc.on("exit", () => {
        proc.dispose();
        if (child === proc) { child = undefined; fail("unavailable"); }
      });
      proc.on("stdout", line => {
        if (proc !== child || room().view.composer() !== target) return;
        try {
          const { type, text } = JSON.parse(line);
          if (type === "error") { fail(text); return; }
          if (type === "listening" || type === "finishing") { state.set(type); return; }
          if (typeof text !== "string") throw Error();
          if (type === "partial") { words.set(text); return; }
          if (type !== "done" || !text.trim()) { fail("empty"); return; }
          child = undefined;
          state.set(null);
          // Only append to the original draft. The user explicitly sends it afterwards.
          const view = room().view;
          const draft = view.draft();
          view.edit(draft + (draft && !/\s$/.test(draft) ? " " : "") + text.trim());
        } catch { fail("unavailable"); }
      });
    } catch { fail("unavailable"); }
  }
  effect(() => {
    const current = room();
    current.view.composer();
    if (!current.view.busy() && !current.archived()) {
      cleanup(keymap.bind({ "mod+shift+d": toggle }, { when: "always" }));
    }
    cleanup(cancel);
  });
  const recording = () => state() === "listening";
  const label = () => recording() ? "完成听写" : state() === "starting" ? "取消听写" : "听写";
  return (
    <View onTouchStart={e => e.stopPropagation()}>
      <SmallIcon id="dictate" label={label()} keys="⇧⌘D" icon="microphone" size={17}
        ink={recording() ? token("destructive") : token("foreground")} click={toggle}
        disabled={room().view.busy() || state() === "finishing"} active={!!state()} />
      {state() ? (
        <ComposerPopup layer={p.layer} close={cancel} voice id="dictation-preview" label="听写"
          style={{ ...popupStyle(), padding: 10, width: 256 }}>
          <View class="flex-row items-center gap-1">
            <Text color="default" variant="body" class="font-semibold flex-1">
              {state() === "error" ? "听写未完成" : state() === "starting" ? "准备听写…" :
                recording() ? "正在听写" : "正在转为文字…"}
            </Text>
            <SmallIcon id="cancel-dictation" label={state() === "error" ? "关闭" : "取消听写"} icon="close" click={cancel} />
            {recording() ? <SmallIcon id="finish-dictation" label="完成听写" icon="check" ink={token("primary")} click={toggle} /> : null}
          </View>
          <Text variant="body" color="default" style={{ numberOfLines: 4, paddingVertical: 5 }}>
            {words() ? words().slice(-70) : "本机识别中文，完成后添加到草稿"}
          </Text>
        </ComposerPopup>
      ) : null}
    </View>
  );
}
