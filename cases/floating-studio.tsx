import { batch, signal, Text, token, View } from "nsh";
import { Button, Switch, TextField, typography, useI18n } from "maomi-ui";
import { canMount, FloatingHandle, FloatingWindow, type FloatingAnchor } from "maomi-ui/platform";

const row = { flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: 10 } as const;
const heading = () => ({ ...typography.subtitle, fontWeight: "600" as const, color: token("foreground") });
const note = () => ({ ...typography.body, color: token("muted-foreground") });
function useCopy() {
  const locale = useI18n();
  return (zh: string, en: string) => locale.locale().startsWith("zh") ? zh : en;
}

const modes = [
  { id: "pet", name: ["桌面宠物", "Pet"], size: { width: 88, height: 80 } },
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
  function show(next: Mode = mode()) {
    batch(() => {
      if (mode() !== next) {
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
      open.set(false);
      expanded.set(false);
      through.set(false);
      anchor.set(undefined);
    });
  }
  return { mode, open, visible, expanded, through, tray, anchor, show, close };
}

function Pet(props: { happy: boolean }) {
  return (
    <View style={{ width: 80, height: 70, alignItems: "center", justifyContent: "flex-end" }}>
      {[false, true].map(right => (
        <View style={{ position: "absolute", top: 7, left: right ? 44 : 8, width: 28, height: 30,
          backgroundColor: "#eba553", borderRadius: 6, alignItems: "center", justifyContent: "center",
          transform: [{ rotate: right ? "18deg" : "-18deg" }] }}>
          <View style={{ width: 15, height: 15, borderRadius: 5, backgroundColor: "#b46338" }} />
        </View>
      ))}
      <View style={{ width: 76, height: 54, borderRadius: 28, backgroundColor: "#ffc77d", alignItems: "center" }}>
        <View style={{ flexDirection: "row", gap: 5 }}>
          {[9, 14, 9].map(height => <View style={{ width: 5, height, borderRadius: 3, backgroundColor: "#da8442" }} />)}
        </View>
        <View style={{ flexDirection: "row", gap: 18, alignItems: "center", height: 14 }}>
          {[false, true].map(() => <View style={{ width: props.happy ? 9 : 6, height: props.happy ? 4 : 10,
            backgroundColor: "#392528", borderRadius: 6 }} />)}
        </View>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 7 }}>
          <View style={{ width: 10, height: 5, borderRadius: 3, backgroundColor: "#ed926a" }} />
          <View style={{ width: 27, height: 16, backgroundColor: "#fff0cb", borderRadius: 10, alignItems: "center" }}>
            <View style={{ width: 8, height: 5, borderRadius: 4, backgroundColor: "#703a30" }} />
          </View>
          <View style={{ width: 10, height: 5, borderRadius: 3, backgroundColor: "#ed926a" }} />
        </View>
      </View>
    </View>
  );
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
  const happy = signal(false);
  const count = signal(0);
  const draft = signal("");
  const message = signal("");
  const failed = signal(false);
  const panel = () => c.expanded() && c.mode() === "agent";
  const submit = () => {
    const item = draft().trim();
    if (item) {
      message.set(item);
      draft.set("");
    }
  };
  const entry = (mode: Mode) => (
    <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
      {mode === "pet" ? (
        <FloatingHandle testID="floating-cat" label={t("摸摸小猫", "Pet the cat")} onPress={() => happy.set(!happy())}>
          <Pet happy={happy()} />
        </FloatingHandle>
      ) : mode === "tools" ? (
        <View style={{ ...row, gap: 5, flexWrap: "nowrap", backgroundColor: token("card"), borderColor: token("border"),
          borderWidth: 1, borderRadius: 14, padding: 8 }}>
          <FloatingHandle testID="floating-grip" label={t("拖动工具栏", "Move toolbar")}><Grip /></FloatingHandle>
          <Button size="small" testID="floating-minus" label="−" appearance="secondary"
            onPress={() => count.set(Math.max(0, count() - 1))} />
          <Text style={{ ...heading(), width: 34, textAlign: "center" }}>{count()}</Text>
          <Button size="small" testID="floating-add" label="+" onPress={() => count.set(Math.min(999, count() + 1))} />
          <Button size="small" label="↺" accessibilityLabel={t("归零", "Reset")} appearance="subtle" onPress={() => count.set(0)} />
        </View>
      ) : (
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
              {mode.id === "pet" ? <Pet happy={happy()} /> : mode.id === "agent" ? <Orb /> : (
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
          defaultSize={mode.size} persistKey={"maomi.widget." + mode.id} snap={snap()} interactive={!c.through()}
          taskbar={taskbar()} topmost={topmost()} transition={still() ? "none" : "zoom"}
          onAnchorChange={c.anchor.set} onPersistenceError={() => failed.set(true)}
          onOpenChange={event => { if (!event.open && c.mode() === mode.id) c.close(); }}
          panel={conversation()}
          fallback={<View style={{ height: panel() ? 252 : 100, maxWidth: 358 }}>{panel() ? conversation() : entry(mode.id)}</View>}>
          {entry(mode.id)}
        </FloatingWindow>
      ))}
    </View>
  );
}
