import { batch, cleanup, effect, lifecycle, perfStats, signal, Text, token, untracked, View } from "nsh";
import {
  Button, DatePicker, OtpInput, Progress, Slider, TextField, Toggle, Toolbar,
  typography, useI18n, usePageActive, useTheme, useWindowInfo,
} from "maomi-ui";
import { MotionSwitch } from "maomi-ui-designs";
import { DesktopConnectionPanel, DesktopGauge, type DesktopSource } from "maomi-ui-designs/desktop";

export const row = { flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: 8 } as const;
export function panel() {
  const theme = useTheme();
  const i18n = useI18n();
  return {
    t: (zh: string, en: string) => i18n.locale().startsWith("zh") ? zh : en,
    card: () => ({ width: "100%" as const, padding: theme.metrics.panel, gap: 12, backgroundColor: theme.tokens.base,
      borderWidth: 1, borderColor: theme.tokens.border, borderRadius: 10 }),
    title: () => ({ ...typography.subtitle, fontWeight: "600" as const, color: theme.tokens.text }),
    note: () => ({ ...typography.body, color: theme.tokens.textSecondary }),
  };
}

function useVisible(visible: () => boolean) {
  const page = usePageActive();
  const win = useWindowInfo();
  return () => {
    const state = win.state;
    return visible() && page() && lifecycle() !== "background" && (!state || state.visible && !state.minimized);
  };
}

const section = (visible: boolean) => ({ display: visible ? "flex" as const : "none" as const,
  width: "100%" as const, flexDirection: "column" as const, alignItems: "stretch" as const, gap: 12 });

/** Controlled fixtures only. No Bluetooth discovery or serial device access. */
export function DeviceSetup(props: { visible: boolean; selected: number; alertMs: number }) {
  const { card, title, note, t } = panel();
  const radio = signal(true);
  const paired = signal(false);
  const challenge = signal("");
  const code = signal("");
  const remaining = signal(0);
  const errors = signal(0);
  let expires = 0;
  const active = useVisible(() => props.visible && props.selected === 3);
  const baud = signal(115200);
  const plugged = signal(true);
  const reserved = signal(false);
  const openPort = signal(false);
  let owner: AbortSignal | undefined;

  function clear() {
    batch(() => { remaining.set(0); code.set(""); challenge.set(""); errors.set(0); });
    expires = 0;
  }
  function request() {
    if (!radio() || paired() || remaining() > 0) return;
    clear();
    expires = Date.now() + 15000;
    challenge.set(String(1000 + Math.floor(Math.random() * 9000)));
    remaining.set(15);
  }
  function confirm() {
    if (!radio() || !remaining() || Date.now() >= expires || code().length !== 4) return;
    if (code() !== challenge()) {
      errors.update(value => value + 1);
      code.set("");
      if (errors() >= 3) remaining.set(0);
      return;
    }
    paired.set(true);
    clear();
  }
  effect(() => {
    if (!active() || !challenge() || !remaining()) return;
    const update = () => remaining.set(Math.max(0, Math.ceil((expires - Date.now()) / 1000)));
    update();
    const timer = setInterval(update, 500);
    return () => clearInterval(timer);
  });
  function device(serial: boolean): DesktopSource {
    const check = () => {
      if (serial ? !plugged() || reserved() : !radio() || !paired()) throw Error("Device unavailable");
    };
    return {
      name: serial ? "UART 01" : "Beacon 01", kind: "simulation",
      async open(signal) {
        check();
        const release = () => {
          if (owner !== signal) return;
          owner = undefined;
          openPort.set(false);
        };
        if (serial) {
          owner = signal;
          openPort.set(true);
          await new Promise<void>(resolve => {
            function done() {
              clearTimeout(timer);
              signal.removeEventListener("abort", done);
              resolve();
            }
            const timer = setTimeout(done, 500);
            signal.addEventListener("abort", done);
          });
          if (signal.aborted || !plugged() || reserved()) {
            release();
            throw Error("Port unavailable");
          }
        }
        return {
          async read() {
            check();
            return { latencyMs: serial ? 8 : 61, detail: serial ? baud() + " baud · 8N1" : t("已配对", "Paired") };
          },
          async send({ text }) { check(); return (serial ? "UART · " : "BLE · ") + text; },
          close: release,
        };
      },
    };
  }
  const bluetooth = device(false);
  const serial = device(true);
  return (
    <View style={section(props.selected === 3 || props.selected === 4)}>
      <View style={section(props.selected === 3)}>
        <View style={card()}>
          <View style={row}>
            <Text style={{ ...title(), flexGrow: 1 }}>Beacon 01</Text>
            <Toggle testID="pair-power" label={t("蓝牙可用", "Bluetooth enabled")} pressed={radio()}
              onPressedChange={next => { radio.set(next); if (!next) clear(); }} />
            <Button testID="pair-request" label={paired() ? t("取消配对", "Forget device") : challenge()
              ? t("重新发送", "Resend") : t("获取配对码", "Get pairing code")}
              disabled={!radio() || remaining() > 0} onPress={() => paired() ? paired.set(false) : request()} />
          </View>
          <Text testID="pair-status" style={note()} accessibilityLiveRegion="polite">
            {!radio() ? t("蓝牙已关闭", "Bluetooth disabled") : paired() ? t("已配对，可连接", "Paired and ready")
              : challenge() && !remaining() ? t("配对码失效，请重新发送", "Code expired. Request another.")
              : t("模拟配对，不访问实际设备。", "Simulated pairing. No device access.")}
          </Text>
          <If when={remaining() > 0}>
            <View style={row}>
              <Text testID="pair-code" style={title()}>{t("模拟验证码 ", "Demo code ") + challenge()}</Text>
              <Text testID="pair-expiry" style={note()}>{remaining() + " s"}</Text>
              <OtpInput testID="pair-input" length={4} groups={2} value={code()} onChange={code.set}
                accessibilityLabel={t("四位配对码", "Four-digit pairing code")}
                errorMessage={errors() ? t("配对码不符，剩余次数 ", "Incorrect. Remaining attempts ") + (3 - errors()) : undefined} />
              <Button testID="pair-verify" label={t("确认配对", "Confirm pairing")} disabled={code().length !== 4} onPress={confirm} />
            </View>
          </If>
        </View>
        <If when={paired()}>
          <DesktopConnectionPanel source={bluetooth} visible={props.visible && props.selected === 3}
            alertMs={props.alertMs} intervalMs={450} testID="link-3" />
        </If>
      </View>
      <View style={section(props.selected === 4)}>
        <View style={card()}>
          <View style={row}>
            <Text style={{ ...title(), flexGrow: 1 }}>{t("模拟串口", "Simulated serial port")}</Text>
            {[9600, 115200].map(speed => <Toggle label={speed + " baud"} testID={"port-" + speed}
              pressed={baud() === speed} onPressedChange={() => baud.set(speed)} disabled={openPort()} />)}
            <Toggle label={t("已插入", "Plugged in")} testID="port-plug" pressed={plugged()} onPressedChange={plugged.set} />
            <Toggle label={t("其他程序占用", "Busy elsewhere")} testID="port-busy" pressed={reserved()} onPressedChange={reserved.set} />
          </View>
          <Text style={note()} testID="port-state" accessibilityLiveRegion="polite">
            {!plugged() ? t("设备已拔出", "Unplugged") : reserved() ? t("端口被占用", "Port busy")
              : openPort() ? t("已占用端口，断开后可调整速率", "Port reserved. Disconnect to change speed.")
              : t("端口可用，未访问物理串口。", "Ready. No hardware access.")}
          </Text>
        </View>
        <DesktopConnectionPanel source={serial} visible={props.visible && props.selected === 4}
          alertMs={props.alertMs} intervalMs={450} testID="link-4" />
      </View>
    </View>
  );
}

export function PassphraseDemo() {
  const { card, note, t } = panel();
  const phrase = signal("");
  const show = signal(false);
  const level = () => {
    const s = phrase();
    if (!s) return 0;
    if (s.length < 8) return 1;
    return s.length >= 12 && /[0-9]/.test(s) && /[^a-zA-Z0-9]/.test(s) && /[a-zA-Z]/.test(s) ? 3 : 2;
  };
  return <View style={card()}>
    <View style={row}>
      <View style={{ flex: 1, minWidth: 180 }}>
        <TextField type={show() ? "text" : "password"} testID="sample-phrase" value={phrase()} maxLength={96} onChange={phrase.set}
          label={t("示例口令强度", "Sample passphrase strength")} placeholder={t("请勿输入真实密码", "Do not use a real password")} />
      </View>
      <Toggle size="small" label={t("显示", "Show")} pressed={show()} onPressedChange={show.set} />
      <Button size="small" appearance="secondary" label={t("清除", "Clear")} onPress={() => { phrase.set(""); show.set(false); }} />
    </View>
    <Progress value={level()} max={3} steps={3} variant="steps" status={level() === 3 ? "completed" : "idle"} />
    <Text testID="sample-level" style={note()}>{[t("未输入", "Empty"), t("较弱", "Short"), t("一般", "Fair"), t("较强", "Strong")][level()]
      + t("  ·  仅演示长度和字符类型。切页即清除，不保存。", "  ·  Length and character types only. Cleared on leaving this page.")}</Text>
  </View>;
}

const pad = (n: number) => String(n).padStart(2, "0");
const time = (ms: number) => pad(Math.floor(ms / 60000)) + ":" + pad(Math.floor(ms / 1000) % 60);
const dateKey = (date: Date) => date.getFullYear() + "-" + pad(date.getMonth() + 1) + "-" + pad(date.getDate());

/** A deterministic audio timeline. It never opens a device or generates sound. */
export function DesktopTools(props: { visible: boolean }) {
  const { title, note, card, t } = panel();
  const visible = useVisible(() => props.visible);
  const live = signal(true);
  const muted = signal(false);
  const level = signal(48);
  const change = signal(0);
  const gain = signal(48);
  const mode = signal<"idle" | "record" | "pause" | "play" | "buffer">("idle");
  const length = signal(0);
  const cursor = signal(0);
  const tools = signal(false);
  const date = signal(dateKey(new Date()));
  let epoch = 0, offset = 0;
  let frame: number | undefined;

  // Incoming measurements can be more frequent than frames. Publish the latest value only.
  function input(value: number) {
    gain.set(value);
    if (frame !== undefined) return;
    frame = requestAnimationFrame(() => {
      frame = undefined;
      change.set(gain() - level());
      level.set(gain());
    });
  }
  cleanup(() => { if (frame !== undefined) cancelAnimationFrame(frame); });
  function update() {
    const elapsed = offset + Math.max(0, Date.now() - epoch);
    if (mode() === "record") length.set(elapsed);
    else if (mode() === "play") {
      cursor.set(Math.min(length(), elapsed));
      if (cursor() >= length()) mode.set("idle");
    }
  }
  function set(next: ReturnType<typeof mode>) {
    update();
    if (next === "record" && mode() !== "pause") { length.set(0); cursor.set(0); }
    if (next === "play" && mode() !== "buffer") cursor.set(0);
    offset = next === "play" ? cursor() : length();
    epoch = Date.now();
    mode.set(next);
  }
  const running = () => mode() === "record" || mode() === "play";
  const playing = () => mode() === "play" || mode() === "buffer";
  const recording = () => mode() === "record" || mode() === "pause";
  effect(() => {
    if (!visible() || !live()) {
      untracked(() => {
        if (mode() === "record") set("pause");
        if (playing()) set("idle");
      });
      return;
    }
    if (!running()) return;
    const timer = setInterval(update, 200);
    return () => clearInterval(timer);
  });
  const reading = () => !live() ? null : muted() || mode() === "pause" || mode() === "buffer" ? 0 : level() / 100;
  const state = () => !live() ? t("设备离线", "Device offline") : ({
    idle: t("就绪", "Ready"), record: t("模拟录音中", "Simulating capture"), pause: t("录音已暂停", "Capture paused"),
    play: t("模拟回放中", "Simulating playback"), buffer: t("等待缓冲", "Buffering"),
  })[mode()];
  const progress = () => length() ? 100 * cursor() / length() : 0;
  function toolbar(id: string) {
    if (id === "close") tools.set(false);
    if (id === "today") date.set(dateKey(new Date()));
    if (id === "reset") {
      set("idle");
      length.set(0);
      cursor.set(0);
      muted.set(false);
      input(48);
    }
  }
  function performanceText() {
    const stats = perfStats();
    if (!stats) return t("暂无监控读数，可用 --fps 启动观察。", "No sample yet. Start with --fps to monitor.");
    return t("绘制 ", "Rendered ") + stats.fps + " fps  ·  " + t("掉帧 ", "Dropped ") + (stats.dropped * 100).toFixed(1)
      + "%  ·  " + t("进程内存 ", "Process memory ") + (stats.memory === null ? "—" : (stats.memory / 1048576).toFixed(1) + " MiB");
  }
  return (
    <View style={section(props.visible)}>
      <View style={card()}>
        <View style={row}>
          <Text style={{ ...title(), flexGrow: 1 }}>{t("麦克风与回放模拟", "Microphone and playback simulation")}</Text>
          <Toggle label={t("设备在线", "Device online")} testID="meter-live" pressed={live()} onPressedChange={live.set} />
          <Toggle label={t("静音", "Mute")} testID="meter-mute" pressed={muted()} disabled={!live()} onPressedChange={muted.set} />
        </View>
        <Text style={note()}>{t("仅模拟电平和播放时序，不采集声音、不产生录音文件。切页或断开设备自动暂停。",
          "Simulated levels and playback timing. No audio capture or recording. Leaving the page pauses the session.")}</Text>
        <View style={{ ...row, padding: 12, borderRadius: 10, gap: 14, backgroundColor: token("muted") }}>
          <DesktopGauge testID="meter-level" variant="meter" value={reading()} active={visible()} label={t("输出电平", "Output level")} />
          <View style={{ flex: 1, minWidth: 168, gap: 6 }}>
            <View style={row}>
              <Text style={note()}>{t("输入电平", "Input level")}</Text>
              <MotionSwitch value={level()} preset="rise" exitPreset="drop" appear={false} duration={120}
                render={value => <Text style={title()}>{String(value) + "%"}</Text>} />
              <Text style={note()} testID="meter-delta">{change() > 0 ? "↑ " + change() : change() < 0 ? "↓ " + -change() : "—"}</Text>
            </View>
            <Slider testID="meter-input" value={gain()} min={0} max={100} step={1} disabled={!live()}
              accessibilityLabel={t("输入电平", "Input level")} onChange={v => { if (typeof v === "number") input(v); }} />
          </View>
          <View style={{ minWidth: 140, gap: 4 }}>
            <Text style={title()} testID="meter-clock">{playing() ? time(cursor()) + " / " + time(length()) : time(length())}</Text>
            <Text style={note()} testID="meter-mode" accessibilityLiveRegion="polite">
              {state() + (muted() ? t("  ·  已静音", "  ·  Muted") : "")}
            </Text>
          </View>
        </View>
        <View style={row}>
          <Button testID="meter-record" disabled={!live() || playing()}
            label={mode() === "record" ? t("暂停", "Pause") : mode() === "pause" ? t("继续录音", "Resume") : t("模拟录音", "Record demo")}
            onPress={() => set(mode() === "record" ? "pause" : "record")} />
          <Button testID="meter-stop" label={t("结束", "Stop")} appearance="secondary"
            disabled={mode() === "idle"} onPress={() => set("idle")} />
          <Button testID="meter-play" label={t("回放", "Play")} appearance="secondary" disabled={!live() || !length() || mode() !== "idle"}
            onPress={() => set("play")} />
          <Toggle testID="meter-buffer" label={t("模拟缓冲", "Simulate buffering")} pressed={mode() === "buffer"}
            disabled={!playing()} onPressedChange={b => set(b ? "buffer" : "play")} />
        </View>
        <If when={playing()}>
          <Progress value={progress()} status="running" indeterminate={mode() === "buffer"} />
        </If>
      </View>
      <View style={{ ...card(), minHeight: 172 }}>
        <View style={row}>
          <Text style={{ ...title(), flexGrow: 1 }}>{t("性能与日历", "Performance and calendar")}</Text>
          <Button label={t("悬浮工具栏", "Floating toolbar")} testID="meter-tools" expanded={tools()}
            appearance="secondary" onPress={() => tools.set(!tools())} />
        </View>
        <Text style={note()} testID="meter-stats">{visible() ? performanceText() : ""}</Text>
        <View style={row}>
          <Text style={note()}>{t("标记日期", "Date")}</Text>
          <DatePicker value={date()} testID="meter-date" accessibilityLabel={t("标记日期", "Date")}
            onChange={next => { if (typeof next === "string") date.set(next); }} />
        </View>
        <If when={tools()}>
          <View style={{ position: "absolute", right: 12, bottom: 12, padding: 6, maxWidth: "98%", borderRadius: 10,
            backgroundColor: token("card"), borderColor: token("border"), borderWidth: 1, boxShadow: "0 4px 16px #10204024" }}>
            <Toolbar testID="meter-toolbar" accessibilityLabel={t("快速工具", "Quick tools")} size="small" variant="text" onAction={toolbar}
              items={[{ id: "today", label: t("今天", "Today") }, { id: "reset", label: t("重置模拟", "Reset demo") },
                { id: "close", label: t("收起", "Collapse") }]} />
          </View>
        </If>
      </View>
    </View>
  );
}
