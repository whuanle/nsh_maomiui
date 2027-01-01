import { batch, effect, signal, Text, token, untracked, View } from "nsh";
import { Button, Switch, TextField, typography, useI18n, useTheme } from "maomi-ui";
import { canMount, FloatingHandle, FloatingWindow, type FloatingAnchor } from "maomi-ui/platform";
import { NoticeBubble, PetBar, PetNoticeWindow, PixelCat, type PetNotice } from "./floating-pet";

const row = { flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: 10 } as const;
const heading = () => ({ ...typography.subtitle, fontWeight: "600" as const, color: token("foreground") });
const note = () => ({ ...typography.body, color: token("muted-foreground") });
function useCopy() {
  const locale = useI18n();
  return (zh: string, en: string) => locale.locale().startsWith("zh") ? zh : en;
}

const modes = [
  { id: "pet", name: ["桌面宠物", "Pet"], size: { width: 136, height: 164 } },
  { id: "tools", name: ["计数工具栏", "Counter"], size: { width: 234, height: 58 } },
  { id: "agent", name: ["悬浮助手", "Assistant"], size: { width: 76, height: 76 } },
] as const;
type Mode = typeof modes[number]["id"];

export function createFloatingDemo() {
  const mode = signal<Mode>("agent");
  const open = signal(false);
  const visible = signal(true);
  const expanded = signal(false);
  const through = signal(false);
  const tray = signal(false);
  const anchor = signal<FloatingAnchor | undefined>(undefined);
  const notice = signal<PetNotice | null>(null);
  let latest: PetNotice | null = null;
  function notify(item: PetNotice) {
    latest = { ...item };
    notice.set(latest);
  }
  const dismiss = () => notice.set(null);
  const replay = () => { if (latest) notify(latest); };
  function show(next: Mode = mode()) {
    batch(() => {
      if (mode() !== next) {
        dismiss();
        mode.set(next);
        anchor.set(undefined);
        expanded.set(false);
      }
      open.set(true);
      through.set(false);
      visible.set(true);
    });
  }
  function close() {
    batch(() => {
      dismiss();
      open.set(false);
      expanded.set(false);
      through.set(false);
      anchor.set(undefined);
    });
  }
  return { mode, open, visible, expanded, through, tray, anchor, show, close, notify, dismiss, notice, replay };
}

function Orb() {
  return (
    <View style={{ width: 68, height: 68, borderRadius: 34, backgroundColor: "#235c59",
      alignItems: "center", justifyContent: "center" }}>
      <View style={{ width: 41, height: 32, borderRadius: 14, borderBottomLeftRadius: 4, backgroundColor: "#e8fff2",
        flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 4 }}>
        {[7, 15, 11, 6].map(height =>
          <View style={{ width: 4, height, backgroundColor: "#23635d", borderRadius: 2 }} />)}
      </View>
    </View>
  );
}

function Grip() {
  return <View style={{ gap: 4, padding: 6 }}>
    {[0, 1, 2].map(() => <View style={{ width: 12, height: 2, backgroundColor: token("muted-foreground") }} />)}
  </View>;
}

export function FloatingStudio(props: { controls?: ReturnType<typeof createFloatingDemo>; overlayGranted?: boolean } = {}) {
  const t = useCopy();
  const c = props.controls ?? createFloatingDemo();
  const native = canMount("Window");
  const topmost = signal(true);
  const taskbar = signal(false);
  const snap = signal(true);
  const still = signal(false);
  const theme = useTheme();
  const animate = signal<boolean | undefined>(undefined);
  const petMotion = () => !still() && (animate() ?? theme.motion !== "reduced");
  const reaction = signal(0);
  const seconds = signal(0);
  const deadline = signal(0);
  const petOpen = () => c.open() && c.mode() === "pet";
  const count = signal(0);
  const draft = signal("");
  const message = signal("");
  const failed = signal(false);
  const panel = () => c.expanded() && c.mode() !== "tools";
  const showNotice = () => petOpen() && c.visible() && !panel() && !!c.notice();
  const welcome = (): PetNotice => ({
    kind: "hello", title: t("你好，我是蓝莓", "Hello, I'm Blueberry"),
    body: t("摸摸我，或点下方时钟试试提醒。", "Pet me, or try the timer below."),
  });
  effect(() => {
    if (!petOpen()) {
      reaction.set(0);
      deadline.set(0);
      seconds.set(0);
      return;
    }
    if (!untracked(c.notice)) c.notify(welcome());
  });
  effect(() => {
    if (!showNotice()) return;
    const id = setTimeout(c.dismiss, 8000);
    return () => clearTimeout(id);
  });
  effect(() => {
    if (!reaction()) return;
    const id = setTimeout(() => reaction.set(0), 1400);
    return () => clearTimeout(id);
  });
  effect(() => {
    if (!petOpen() || !deadline()) return;
    const until = deadline();
    const tick = () => {
      const left = Math.max(0, Math.ceil((until - Date.now()) / 1000));
      seconds.set(left);
      if (!left) {
        deadline.set(0);
        c.notify({ kind: "done", title: t("计时结束", "Time's up"), body: t("休息一下，看看远处吧。", "Rest your eyes and look into the distance.") });
        reaction.set(1);
      }
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  });
  const petLabels = () => ({
    note: t("写笔记", "Write a note"),
    timer: seconds() ? t("取消计时", "Cancel timer") : t("十秒后提醒我", "Remind me in 10 seconds"),
    bell: t("重看通知", "Replay notification"),
  });
  function petAction(action: "note" | "timer" | "bell") {
    if (action === "note") {
      c.dismiss();
      c.expanded.set(true);
    } else if (action === "bell") c.replay();
    else if (seconds()) {
      deadline.set(0);
      seconds.set(0);
      c.notify({ kind: "timer", title: t("计时已取消", "Timer cancelled"), body: t("点时钟可以重新开始。", "Tap the timer to start again.") });
    } else {
      deadline.set(Date.now() + 10000);
      c.notify({ kind: "timer", title: t("已开始计时", "Timer started"), body: t("10 秒后提醒你，再点一次可取消。", "10 seconds to go. Tap again to cancel.") });
    }
  }
  function pat() {
    reaction.set(reaction() + 1);
    c.notify({ kind: "hello", title: t("蓝莓", "Blueberry"), body: t("喵～ 我在这里陪你。", "Purr… I'm here with you.") });
  }
  const submit = () => {
    const item = draft().trim();
    if (item) {
      message.set(item);
      draft.set("");
      if (petOpen()) {
        c.expanded.set(false);
        c.notify({ kind: "done", title: t("笔记已保存", "Note saved"), body: item });
        reaction.set(1);
      }
    }
  };
  const entry = (mode: Mode, preview = false) => (
    <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
      {mode === "pet" ? (
        <View style={{ alignItems: "center", gap: 2 }}>
          {preview ? <PixelCat size={120} awake={false} happy /> : (
            <FloatingHandle testID="floating-cat" label={t("摸摸蓝莓", "Pet Blueberry")} onPress={pat}>
              <PixelCat size={120} awake={petMotion() && c.visible()} happy={reaction() > 0} />
            </FloatingHandle>
          )}
          <PetBar seconds={seconds()} labels={petLabels()} onAction={preview ? undefined : petAction} />
        </View>
      ) : mode === "tools" ? (
        <View style={{ ...row, gap: 5, flexWrap: "nowrap", backgroundColor: token("card"), borderColor: token("border"),
          borderWidth: 1, borderRadius: 14, padding: 8 }}>
          {preview ? <Grip /> : <FloatingHandle testID="floating-grip" label={t("拖动工具栏", "Move toolbar")}><Grip /></FloatingHandle>}
          <Button size="small" testID={preview ? undefined : "floating-minus"} label="−" appearance="secondary"
            onPress={() => count.set(Math.max(0, count() - 1))} />
          <Text style={{ ...heading(), width: 34, textAlign: "center" }}>{count()}</Text>
          <Button size="small" testID={preview ? undefined : "floating-add"} label="+" onPress={() => count.set(Math.min(999, count() + 1))} />
          <Button size="small" label="↺" accessibilityLabel={t("归零", "Reset")} appearance="subtle" onPress={() => count.set(0)} />
        </View>
      ) : preview ? <Orb /> : (
        <FloatingHandle testID="floating-orb" label={t("展开助手", "Open assistant")} onPress={() => c.expanded.set(true)}>
          <Orb />
        </FloatingHandle>
      )}
    </View>
  );
  const conversation = () => (
    <View testID="floating-dialog" style={{ flex: 1, gap: 12, padding: 16, borderRadius: 18,
      backgroundColor: token("card"), borderWidth: 1, borderColor: token("border") }}>
      <View style={row}>
        <View style={{ flex: 1 }}><Text style={heading()}>{t("随手记", "Quick note")}</Text></View>
        <Button testID="floating-fold" size="small" appearance="secondary" label={t("收起", "Collapse")} onPress={() => c.expanded.set(false)} />
      </View>
      <View style={{ flex: 1, borderRadius: 10, backgroundColor: token("muted"), padding: 12 }}>
        <Text style={{ ...note(), numberOfLines: 3 }}>
          {message() ? t("已记下 · ", "Noted · ") + message() : t("想记下什么？我会在本次会话保留最后一条笔记。", "I’ll keep your latest note for this session.")}
        </Text>
      </View>
      <TextField autoFocus testID="floating-draft" value={draft()} onChange={draft.set} onSubmit={submit}
        maxLength={120} placeholder={t("输入笔记，回车保存", "Type a note and press Enter")} />
      <View style={{ ...row, justifyContent: "space-between" }}>
        <Text style={note()}>{t("本地会话", "Local session")}</Text>
        <Button size="small" label={t("记下", "Save")} testID="floating-send" disabled={!draft().trim()} onPress={submit} />
      </View>
    </View>
  );
  const surface = () => c.anchor();
  const status = () => !c.open() ? t("未打开", "Closed")
    : !c.visible() ? t("已隐藏", "Hidden") : c.through() ? t("鼠标穿透中", "Click-through")
    : panel() ? t("输入面板", "Editing") : t("待机", "Idle");
  return (
    <View style={{ gap: 16 }}>
      <Text style={heading()}>{t("桌面悬浮窗", "Desktop widgets")}</Text>
      <Text style={note()}>{native
        ? t("选择一个入口。拖动可调整位置，点击小猫或助手试试。", "Pick a widget. Drag to move it, or click the cat or assistant.")
        : t("此宿主不支持独立窗口，以下操作在页内预览。", "This host has no native windows. Try an inline preview below.")}</Text>
      <View style={{ ...row, alignItems: "stretch" }}>
        {modes.map(mode => (
          <View testID={"floating-" + mode.id} accessibilityLabel={t(mode.name[0], mode.name[1])} role="button" onPress={() => c.show(mode.id)}
            style={{ flex: 1, minWidth: 154, backgroundColor: token("card"), borderWidth: 1, borderRadius: 14,
              borderColor: c.mode() === mode.id && c.open() ? token("primary") : token("border"), alignItems: "center",
              padding: 14, gap: 8 }} hoverStyle={{ backgroundColor: token("muted") }}>
            <View style={{ height: 80, alignItems: "center", justifyContent: "center" }}>
              {mode.id === "pet" ? <PixelCat size={72} awake={false} happy={reaction() > 0} /> : mode.id === "agent" ? <Orb /> : (
                <View style={{ ...row, gap: 5, padding: 6, borderWidth: 1, borderRadius: 10, borderColor: token("border") }}>
                  <Grip /><Text style={heading()}>−　{count()}　+</Text>
                </View>
              )}
            </View>
            <Text style={heading()}>{t(mode.name[0], mode.name[1])}</Text>
          </View>
        ))}
      </View>
      <View style={{ backgroundColor: token("card"), borderWidth: 1, borderColor: token("border"), borderRadius: 14, gap: 14, padding: 16 }}>
        <View style={row}>
          <Text testID="floating-status" style={heading()}>{status()}</Text>
          <If when={!!surface()}>
            <Text style={note()}>{Math.round(surface()!.origin.x)} / {Math.round(surface()!.origin.y)}　{surface()!.size.width} × {surface()!.size.height} pt</Text>
          </If>
          <If when={failed()}><Text style={note()}>{t("位置存储不可用", "Position storage unavailable")}</Text></If>
        </View>
        <View style={row}>
          <Button testID="floating-show" label={t("显示并恢复交互", "Show and enable input")} onPress={() => c.show()} />
          <Button testID="floating-hide" label={t("隐藏", "Hide")} appearance="secondary"
            disabled={!c.open() || !c.visible()} onPress={() => c.visible.set(false)} />
          <Button testID="floating-close" label={t("关闭", "Close")} appearance="secondary" disabled={!c.open()} onPress={c.close} />
        </View>
        <If when={petOpen()}>
          <View style={{ ...row, borderTopWidth: 1, borderColor: token("border"), paddingTop: 12 }}>
            <Switch testID="pet-motion" label={t("桌宠动画", "Pet animation")} checked={petMotion()} disabled={still()} onChange={animate.set} />
            <Button testID="pet-test-notice" size="small" label={t("发送测试通知", "Test notification")} appearance="secondary"
              disabled={!c.visible() || panel()}
              onPress={() => c.notify({ kind: "done", title: t("测试通知", "Test notification"), body: t("蓝莓已收到你的消息。", "Blueberry received your message.") })} />
            <Text style={note()}>{t("猫咪脚下可写笔记、计时 10 秒和重看通知。", "Use the pet’s bar for notes, a 10s timer and the latest alert.")}</Text>
          </View>
        </If>
        <View style={row}>
          <Switch label={t("置顶", "On top")} disabled={!native} checked={topmost()} onChange={topmost.set} testID="floating-top" />
          <Switch label={t("任务栏显示", "Taskbar")} disabled={!native} checked={taskbar()} onChange={taskbar.set} testID="floating-taskbar" />
          <Switch label={t("边缘吸附", "Snap")} disabled={!native} checked={snap()} onChange={snap.set} testID="floating-snap" />
          <Switch label={t("鼠标穿透", "Click-through")} disabled={!native || !props.overlayGranted || !c.open() || !c.visible()} checked={c.through()} testID="floating-through"
            onChange={enabled => { c.expanded.set(false); c.through.set(enabled); }} />
          <Switch label={t("即时切换", "No animation")} checked={still()} onChange={still.set} testID="floating-still" />
          <If when={native && !!props.controls && !!props.overlayGranted}>
            <Switch label={t("系统托盘", "Tray")} checked={c.tray()} onChange={c.tray.set} testID="floating-tray" />
          </If>
        </View>
        <Text style={note()}>{native
          ? props.overlayGranted
            ? t("各入口分别记住位置。穿透时，在此恢复交互或从托盘恢复。任务栏和跨应用置顶以系统支持为准。",
              "Positions are saved separately. Restore input here or from the tray. Taskbar and window levels depend on the host.")
            : t("此示例未开启穿透权限。请在项目根目录执行 nsh run examples/floating，体验鼠标穿透和托盘恢复。",
              "Run nsh run examples/floating from the project root for click-through and tray recovery.")
          : t("页内预览不改变桌面、焦点或任务栏。", "Inline previews leave the desktop and taskbar unchanged.")}</Text>
      </View>
      {modes.map(mode => (
        <FloatingWindow id={"maomi-float-" + mode.id} title={t(mode.name[0], mode.name[1])}
          open={c.open() && c.mode() === mode.id} visible={c.visible()} expanded={panel()} panelSize={{ width: 358, height: 252 }}
          defaultSize={mode.size} persistKey={mode.id === "pet" ? "maomi.widget.pet.v2" : "maomi.widget." + mode.id}
          dragPreview={() => entry(mode.id, true)} passThroughEmpty={!!props.overlayGranted}
          snap={snap()} interactive={!c.through()}
          taskbar={taskbar()} topmost={topmost()} transition={still() ? "none" : "zoom"}
          onAnchorChange={c.anchor.set} onPersistenceError={() => failed.set(true)}
          onOpenChange={event => { if (!event.open && c.mode() === mode.id) c.close(); }}
          panel={conversation()}
          fallback={<View style={{ height: panel() ? 252 : Math.max(100, mode.size.height), maxWidth: 358 }}>
            {panel() ? conversation() : entry(mode.id)}
          </View>}>
          {entry(mode.id)}
        </FloatingWindow>
      ))}
      <If when={showNotice()}>
        {native ? (
          <If when={!!surface()}>
            <PetNoticeWindow anchor={surface()!} topmost={topmost()} through={c.through()} still={still()}
              notice={c.notice()!} dismiss={c.dismiss} dismissLabel={t("关闭通知", "Dismiss notification")} />
          </If>
        ) : <NoticeBubble notice={c.notice()!} dismiss={c.dismiss} still={still()} dismissLabel={t("关闭通知", "Dismiss notification")} />}
      </If>
    </View>
  );
}
