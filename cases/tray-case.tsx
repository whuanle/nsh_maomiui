import { cleanup, mount, platform, signal, Text, token, View } from "nsh";
import { Application } from "nsh/desktop";
import { Button, typography } from "../src/framework";
import { canMount, currentWindow, useTray, Window } from "../src/framework/platform";
import icon from "./media/tray-timer.svg";

const digits = (n: number) => String(n).padStart(2, "0");
const clock = (seconds: number) => digits(Math.floor(seconds / 60)) + ":" + digits(seconds % 60);

function Timer() {
  const win = canMount("Window") ? currentWindow() : undefined;
  const enabled = signal(false);
  const running = signal(true);
  const seconds = signal(0);
  let elapsed = 0;
  let since = performance.now();
  // Use elapsed time even if the host coalesces ticks while the window is hidden.
  const tick = () => seconds.set(Math.floor((elapsed + performance.now() - since) / 1000));
  let timer = setInterval(tick, 250);
  const toggleClock = () => {
    if (running()) {
      clearInterval(timer);
      elapsed += performance.now() - since;
      seconds.set(Math.floor(elapsed / 1000));
    } else {
      since = performance.now();
      timer = setInterval(tick, 250);
    }
    running.set(!running());
  };
  const reset = () => {
    since = performance.now();
    elapsed = 0;
    seconds.set(0);
  };
  let restore: ReturnType<typeof setTimeout> | undefined;
  const show = () => {
    clearTimeout(restore);
    win?.focus();
  };
  const hide = () => {
    if (!enabled()) return;
    clearTimeout(restore);
    restore = setTimeout(show, 5000);
    win?.hide();
  };
  const remove = () => {
    show();
    enabled.set(false);
  };
  cleanup(() => {
    clearInterval(timer);
    clearTimeout(restore);
  });

  const state = () => running() ? "计时中" : "已暂停";
  const action = () => running() ? "暂停计时" : "继续计时";
  const desktop = useTray(() => enabled() ? {
    icon,
    tooltip: "Maomi · " + state(),
    onClick: show,
    menu: [
      { label: "显示主窗口", onSelect: show },
      { label: action(), onSelect: toggleClock },
      { label: "归零", onSelect: reset },
      { type: "separator" },
      { label: "关闭托盘", onSelect: remove },
      { label: "退出应用", role: "quit" },
    ],
  } : null);
  if (desktop) Application.setQuitMode("lastWindowClosed");
  const web = platform.os === "web";
  const host = web ? "Web" : platform.os === "macos" ? "macOS" : platform.os[0].toUpperCase() + platform.os.slice(1);
  const hint = () => !desktop
    ? (web ? "浏览器不支持系统托盘，可在此页面操作计时器。" : "当前平台不支持系统托盘，可在窗口内操作计时器。")
    : enabled() ? "单击秒表图标显示主窗口，右击可操作计时器。隐藏后 5 秒自动恢复。"
    : "启用后可从系统托盘操作计时器。关闭主窗口会退出应用。";

  return (
    <View style={{ flex: 1, width: "100%", maxWidth: 640, alignSelf: "center", justifyContent: "center",
      padding: 24, gap: 18, backgroundColor: token("background") }}>
      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
        <Text style={{ ...typography.heading, fontWeight: "600", color: token("foreground") }}>托盘计时器</Text>
        <Text style={{ ...typography.body, color: token("muted-foreground") }}>{host}</Text>
      </View>
      <View style={{ alignItems: "center", gap: 10, padding: 18, backgroundColor: token("card"), borderRadius: 12 }}>
        <Text style={{ ...typography.subtitle, color: token("muted-foreground") }}>{state()}</Text>
        <Text style={{ fontSize: 48, lineHeight: 58, fontWeight: "600", color: token("foreground") }}>
          {clock(seconds())}
        </Text>
        <View style={{ flexDirection: "row", gap: 10 }}>
          <Button testID="tray-clock" label={action()} onPress={toggleClock} />
          <Button testID="tray-reset" label="归零" appearance="secondary" onPress={reset} />
        </View>
      </View>
      <View style={{ gap: 10 }}>
        <View style={{ flexDirection: "row", gap: 10, flexWrap: "wrap" }}>
          <Button testID="tray-toggle" label={enabled() ? "关闭托盘" : "启用托盘"} disabled={!desktop}
            appearance="secondary" onPress={() => enabled() ? remove() : enabled.set(true)} />
          <If when={desktop}>
            <Button testID="tray-hide" label="隐藏 5 秒" disabled={!enabled()} appearance="secondary" onPress={hide} />
          </If>
        </View>
        <Text style={{ ...typography.body, color: token("muted-foreground") }}>{hint()}</Text>
      </View>
    </View>
  );
}

mount(() => canMount("Window")
  ? <Window id="main" title="Maomi · 托盘计时器" defaultSize={{ width: 560, height: 430 }} minSize={{ width: 360, height: 400 }}>
      <Timer />
    </Window>
  : <Timer />);
