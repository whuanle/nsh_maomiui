import { batch, cleanup, effect, keymap, signal, Storage, Text, token, View } from "nsh";
import { AlertDialog } from "nsh/base";
import {
  Button, ResizablePanel, ResizablePanelGroup, TextField, Toggle,
  useLayoutWidth, usePageActive,
} from "maomi-ui";
import { TypingIndicator } from "maomi-ui-designs";
import { AsyncActionButton, useDesktopMotionActive, type AsyncActionStatus } from "maomi-ui-designs/desktop";

import type { DesktopNotebook, DesktopRevision } from "./desktop-sources";
import { panel, row } from "./desktop-tools";

const defaults = { autosave: true, delay: 800, alert: 250 };
const valid = (n: number, min: number, max: number) => Number.isInteger(n) && n >= min && n <= max;
export function desktopPreferences() {
  const preferencePath = "maomi.desktop.preferences.v1";
  const values = signal(defaults);
  const status = signal<AsyncActionStatus>("idle");
  const fault = signal(false);
  let disposed = false, touched = false;
  cleanup(() => { disposed = true; });
  void Storage.getItem(preferencePath).then(raw => {
    if (disposed || touched || !raw) return;
    const saved = JSON.parse(raw);
    if (typeof saved.autosave === "boolean" && valid(saved.delay, 200, 5000) && valid(saved.alert, 50, 2000)) {
      values.set(saved);
    }
  }).catch(() => { if (!disposed && !touched) status.set("failed"); });
  async function save(next: typeof defaults) {
    if (disposed || status() === "running") return;
    touched = true;
    status.set("running");
    const previous = values();
    values.set(next);
    try {
      if (fault()) throw Error("Simulated settings failure");
      await Storage.setItem(preferencePath, JSON.stringify(next));
      if (!disposed) status.set("completed");
    } catch {
      if (!disposed) batch(() => { values.set(previous); status.set("failed"); });
    }
  }
  return { values, status, fault, save };
}
type Preferences = ReturnType<typeof desktopPreferences>;

export function DesktopSettings(props: { preferences: Preferences }) {
  const { t, title, card, note } = panel();
  const { values, status, fault, save } = props.preferences;
  const delay = signal<string | null>(null);
  const alert = signal<string | null>(null);
  const next = () => ({ ...values(), delay: Number(delay() ?? values().delay), alert: Number(alert() ?? values().alert) });
  const delayOK = () => valid(next().delay, 200, 5000);
  const alertOK = () => valid(next().alert, 50, 2000);
  const pending = () => next().delay !== values().delay || next().alert !== values().alert;
  const busy = () => status() === "running";
  return (
    <View style={card()}>
      <View style={row}>
        <Text style={{ ...title(), flexGrow: 1 }}>{t("本机偏好", "Local settings")}</Text>
        <Toggle testID="pref-fail" label={t("模拟写入失败", "Reject writes")} pressed={fault()} onPressedChange={fault.set} />
      </View>
      <View style={row}>
        <Toggle testID="pref-autosave" label={t("自动保存", "Autosave")} disabled={busy()} pressed={values().autosave}
          onPressedChange={autosave => void save({ ...values(), autosave })} />
        <Text style={note()}>{t("开关立即生效。保存失败时回到原值。", "This switch applies immediately and rolls back on failure.")}</Text>
      </View>
      <View style={row}>
        <View style={{ width: 220 }}>
          <TextField testID="pref-delay" label={t("保存延迟 (ms)", "Autosave delay (ms)")} value={delay() ?? String(values().delay)}
            onChange={delay.set} disabled={busy()} errorMessage={delayOK() ? undefined : t("请输入 200 至 5000 的整数", "Enter 200 to 5000")} />
        </View>
        <Button testID="pref-less" appearance="secondary" label="−100" disabled={!delayOK() || next().delay <= 200 || busy()}
          onPress={() => delay.set(String(Math.max(200, next().delay - 100)))} />
        <Button testID="pref-more" appearance="secondary" label="+100" disabled={!delayOK() || next().delay >= 5000 || busy()}
          onPress={() => delay.set(String(Math.min(5000, next().delay + 100)))} />
      </View>
      <View style={row}>
        <View style={{ width: 220 }}>
          <TextField testID="pref-alert" label={t("连接告警阈值 (ms)", "Latency threshold (ms)")} value={alert() ?? String(values().alert)}
            onChange={alert.set} disabled={busy()} errorMessage={alertOK() ? undefined : t("请输入 50 至 2000 的整数", "Enter 50 to 2000")} />
        </View>
        <Button testID="pref-alert-less" appearance="secondary" label="−50" disabled={!alertOK() || next().alert <= 50 || busy()}
          onPress={() => alert.set(String(Math.max(50, next().alert - 50)))} />
        <Button testID="pref-alert-more" appearance="secondary" label="+50" disabled={!alertOK() || next().alert >= 2000 || busy()}
          onPress={() => alert.set(String(Math.min(2000, next().alert + 50)))} />
      </View>
      <View style={row}>
        <Button label={t("应用", "Apply")} testID="pref-apply" disabled={!delayOK() || !alertOK() || !pending() || busy()}
          onPress={() => void save(next())} />
        <Button label={t("恢复默认值", "Reset to defaults")} appearance="secondary" testID="pref-reset" disabled={busy()}
          onPress={() => { delay.set(null); alert.set(null); void save(defaults); }} />
        <Text testID="pref-result" accessibilityLiveRegion="polite" style={note()}>
          {status() === "failed" ? t("保存失败，原设置已保留", "Failed. Previous settings retained.") :
            pending() ? t("更改待应用", "Pending changes") : busy() ? t("保存中", "Saving") : t("已应用", "Applied")}
        </Text>
      </View>
    </View>
  );
}

interface WorkspaceProps {
  visible: boolean;
  preferences: Preferences;
  notebook?: DesktopNotebook;
  onGuard?: (guard?: () => Promise<boolean>) => void;
}

export function DesktopWorkspace(props: WorkspaceProps) {
  const { t, title, card, note } = panel();
  const motion = useDesktopMotionActive();
  const page = usePageActive();
  const width = useLayoutWidth();
  const sidebar = signal(true);
  const current = signal(0);
  const offline = signal(false);
  const fault = signal(false);
  const closed = signal<number[]>([]);
  const prefs = props.preferences.values;
  const confirming = signal(false);
  const remote = props.notebook;
  const lifetime = new AbortController();
  cleanup(() => lifetime.abort());
  const tabs = ["Brief", "Notes"].map(name => {
    const draft = signal("");
    const saved = signal("");
    const dirty = () => draft() !== saved();
    const selection = signal<{ start: number; end: number } | undefined>(undefined);
    const composing = signal(false);
    const conflict = signal<string | undefined>(undefined);
    const status = signal<AsyncActionStatus>("idle");
    const key = "maomi.desktop.notes." + name;
    let disposed = false, version = 0;
    let timer: number | undefined;
    let revision: DesktopRevision | undefined;
    let pending = Promise.resolve();
    let started = false;
    function load() {
      started = true;
      pending = (remote ? remote.load(name, lifetime.signal).then(next => {
        revision = next;
        return next.text;
      }) : Storage.getItem(key)).then(value => {
        if (!disposed) batch(() => {
          if (version === 0) draft.set(value ?? "");
          else if (remote && value && draft() !== value) conflict.set(value);
          saved.set(value ?? "");
        });
      }).catch(() => { if (!disposed) status.set("failed"); });
    }
    if (remote) effect(() => { if (props.visible && page() && !started) load(); });
    else load();
    if (!remote) cleanup(Storage.on("change", change => {
      if (disposed || change.key != null && change.key !== key) return;
      const value = change.value ?? "";
      batch(() => {
        if (value === saved()) { conflict.set(undefined); return; }
        if (dirty() || composing()) {
          conflict.set(value);
          status.set("failed");
          return;
        }
        version++;
        saved.set(value);
        draft.set(value);
        selection.set(undefined);
        status.set("idle");
      });
    }));
    function save(overwrite?: string) {
      clearTimeout(timer);
      if (disposed || composing() || status() === "running" || conflict() !== undefined && overwrite === undefined) return pending;
      const before = version, text = draft();
      status.set("running");
      pending = pending.then(async () => {
        if (disposed || before !== version) return;
        try {
          if (offline() || fault()) throw Error("Save unavailable");
          const expected = overwrite ?? saved();
          let disk: string;
          if (remote) {
            revision ??= await remote.load(name, lifetime.signal);
            disk = revision.text;
            if (disposed || version !== before) return;
            if (disk === expected && disk !== text) {
              revision = await remote.write(name, text, revision.revision, lifetime.signal);
              disk = revision.text;
            }
          } else {
            disk = await Storage.getItem(key) ?? "";
            if (disposed || version !== before) return;
            if (disk === expected && disk !== text) { await Storage.setItem(key, text); disk = text; }
          }
          if (disposed) return;
          if (disk !== text) {
            conflict.set(disk);
            status.set("failed");
            return;
          }
          if (!disposed) batch(() => {
            saved.set(text);
            conflict.set(undefined);
            if (version === before) status.set("completed");
          });
        } catch { if (!disposed && before === version) status.set("failed"); }
      });
      return pending;
    }
    function edit(text: string) {
      version++;
      draft.set(text);
      status.set("idle");
    }
    function acceptOther() {
      const disk = conflict() ?? saved();
      clearTimeout(timer);
      version++;
      batch(() => { draft.set(disk); saved.set(disk); conflict.set(undefined); selection.set(undefined); status.set("idle"); });
    }
    effect(() => {
      const { autosave, delay } = prefs();
      clearTimeout(timer);
      if (confirming() || !autosave || !dirty() || composing() || status() !== "idle" || conflict() !== undefined) return;
      timer = setTimeout(() => void save(), delay);
    });
    cleanup(() => { disposed = true; clearTimeout(timer); });
    return { name, status, draft, saved, selection, composing, dirty, edit, save, conflict, acceptOther,
      settled: () => pending };
  });
  const active = () => tabs[current()];
  const show = (i: number) => {
    if (active()?.composing()) return;
    closed.update(items => items.filter(id => id !== i));
    current.set(i);
  };
  const restore = () => { if (closed().length) show(closed().at(-1)!); };
  const close = () => {
    const id = current();
    if (id < 0 || active().composing()) return;
    closed.update(items => [...items, id]);
    current.set(tabs.findIndex((_, i) => !closed().includes(i)));
  };
  props.onGuard?.(async () => {
    if (confirming() || tabs.some(tab => tab.composing())) return false;
    confirming.set(true);
    try {
      await Promise.all(tabs.map(tab => tab.settled()));
      if (!tabs.some(tab => tab.dirty())) return true;
      const { action } = await AlertDialog.show({
        title: t("仍有未保存的便笺", "Unsaved notes"), description: tabs.filter(tab => tab.dirty()).map(tab => tab.name).join(" · "),
        actions: [
          { id: "cancel", label: t("取消", "Cancel"), role: "cancel" },
          { id: "discard", label: t("放弃", "Discard"), role: "destructive" },
          { id: "save", label: t("保存全部", "Save all"), role: "default" },
        ],
      });
      if (action === "discard") { for (const tab of tabs) if (tab.dirty()) tab.acceptOther(); return true; }
      if (action !== "save") return false;
      await Promise.all(tabs.filter(tab => tab.dirty()).map(tab => tab.save()));
      const failure = tabs.findIndex(tab => tab.dirty());
      if (failure >= 0) show(failure);
      return failure < 0;
    } finally { confirming.set(false); }
  });
  cleanup(() => props.onGuard?.());
  effect(() => {
    if (!props.visible || !page()) return;
    return keymap.bind({ "mod+s": () => { void active()?.save(); }, "mod+shift+t": restore });
  });
  return (
    <View style={card()} onLayout={width.onLayout}>
      <View style={row}>
        <Text style={{ ...title(), flexGrow: 1 }}>{remote ? t("服务便笺 · ", "Service notes · ") + remote.name : t("本地便笺", "Local notes")}</Text>
        <Toggle testID="desktop-sidebar" label={t("侧栏", "Sidebar")} size="small" pressed={sidebar()} onPressedChange={sidebar.set} />
        <Toggle testID="desktop-save-failure" label={t("模拟保存失败", "Simulate failure")} size="small"
          pressed={fault()} onPressedChange={fault.set} />
        <Toggle testID="desktop-offline" label={t("模拟离线", "Simulate offline")} size="small" pressed={offline()}
          onPressedChange={next => {
            offline.set(next);
            if (!next && !fault() && prefs().autosave) {
              for (const tab of tabs) if (tab.dirty() && tab.conflict() === undefined) void tab.save();
            }
          }} />
      </View>
      <View style={row}>
        {tabs.map((tab, i) => <If when={!closed().includes(i)}>
          <Toggle label={tab.name + (tab.dirty() ? " •" : "")}
            testID={"desktop-note-" + i} pressed={current() === i} onPressedChange={() => show(i)} />
        </If>)}
        <Button testID="desktop-close" variant="text" label={t("关闭标签", "Close tab")} disabled={current() < 0} onPress={close} />
        <Button testID="desktop-restore" appearance="secondary" label={t("恢复标签 ", "Restore ") + keymap.label("mod+shift+t")}
          disabled={!closed().length} onPress={restore} />
      </View>
      <ResizablePanelGroup testID="desktop-split" style={{ height: 218 }} handleVariant="grip"
        handleAccessibilityLabel={t("调整侧栏", "Resize sidebar")}>
        <ResizablePanel testID="desktop-side" visible={sidebar() && width.width() >= 570} defaultSize={175} minSize={128} maxSize={260}>
          <View style={{ gap: 8, padding: 10, backgroundColor: token("muted"), height: "100%" }}>
            <Text style={title()}>{t("全部便笺", "All notes")}</Text>
            {tabs.map((tab, i) => <Button testID={"desktop-side-" + i} variant="text" label={tab.name + (closed().includes(i) ? " ↶" : "")}
              onPress={() => show(i)} />)}
          </View>
        </ResizablePanel>
        <ResizablePanel minSize={186}>
          {tabs.map((tab, i) => <View style={{ display: current() === i ? "flex" : "none", width: "100%", flexDirection: "column", alignItems: "stretch", gap: 6, paddingHorizontal: 8 }}>
            <TextField testID={"desktop-draft-" + i} label={tab.name} multiline rows={6} maxLength={4000}
              placeholder={t("输入测试内容…", "Type sample text…")} value={tab.draft()} onChange={tab.edit}
              onSelectionChange={range => { if (current() === i) tab.selection.set(range); }}
              onCompositionChange={({ composing }) => tab.composing.set(composing)} />
            <Text testID={"desktop-selection-" + i} style={note()}>{tab.draft().length + "  ·  " + t("选区 ", "Selection ")
              + (tab.selection()?.start ?? 0) + "–" + (tab.selection()?.end ?? 0)}</Text>
          </View>)}
          <If when={current() < 0}><Text style={note()}>{t("可从侧栏或恢复标签重新打开。", "Restore a tab or reopen it from the sidebar.")}</Text></If>
        </ResizablePanel>
      </ResizablePanelGroup>
      <If when={current() >= 0}>
        <View style={row}>
          <AsyncActionButton testID="desktop-save" label={t("保存", "Save")} status={active().status()}
            disabled={active().composing() || active().conflict() !== undefined} labels={{ completed: t("已保存", "Saved") }} onPress={() => void active().save()} />
          <Text style={{ ...note(), flexShrink: 1 }} accessibilityLiveRegion="polite">{active().conflict() !== undefined
            ? t("草稿保留，请先选择保留的版本。", "Draft retained. Choose a version first.")
            : active().status() === "failed"
            ? t("保存失败，草稿保留。恢复连接或关闭故障模拟后重试。", "Save failed. Draft retained. Reconnect or disable the fault and retry.")
            : prefs().autosave ? t("停止输入 ", "Pause ") + prefs().delay + t(" ms 后自动保存", " ms to autosave") : t("手动保存", "Manual save")}</Text>
          {active().dirty() && active().status() === "idle" && !offline()
            ? <TypingIndicator testID="desktop-typing" active={props.visible && motion()} /> : null}
        </View>
        <If when={active().conflict() !== undefined}>
          <View style={row}>
            <Text role="alert" style={note()}>{remote ? t("服务端已有新版本。", "There is a newer server version.")
              : t("其他窗口已更改此便笺。", "Another window changed this note.")}</Text>
            <Text testID="desktop-other-preview" style={{ ...note(), flex: 1, minWidth: 110, numberOfLines: 2 }}>
              {active().conflict() || t("（空白）", "(empty)")}
            </Text>
            <Button label={t("采用存储版本", "Load stored copy")} testID="desktop-load-other"
              disabled={active().status() === "running"} onPress={() => active().acceptOther()} />
            <Button label={t("用草稿覆盖", "Overwrite with draft")} testID="desktop-overwrite"
              disabled={active().status() === "running"} onPress={() => void active().save(active().conflict())} />
          </View>
        </If>
      </If>
    </View>
  );
}
