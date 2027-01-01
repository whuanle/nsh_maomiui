import { readFile, stat } from "fs/promises";
import { effect, keymap, lifecycle, signal, Storage, Text, token, View } from "nsh";
import {
  Button, Checkbox, Command, DragDropProvider, Draggable, DropZone, FileUpload, Progress, Toggle,
  usePageActive, useWindowInfo, typography,
} from "maomi-ui";
import { DesktopConnectionPanel, TransferItem, useTransferQueue, type DesktopSource,
  type TransferEntry, type TransferWork } from "maomi-ui-designs/desktop";
import { DesktopMotion, type DemoFooter } from "./desktop-motion";
import { localDevice, simulatedDevice, type DesktopNotebook } from "./desktop-sources";
import { DeviceSetup, DesktopTools, PassphraseDemo, panel, row } from "./desktop-tools";
import { desktopPreferences, DesktopSettings, DesktopWorkspace } from "./desktop-workspace";

const maxSize = 1024 * 1024;
const limit = 8;
const chunk = 8192;
const uniqueKey = () => "maomi.desktop.probe." + Date.now() + "." + Math.random().toString(36).slice(2);

async function resolveFiles(uris: readonly string[], available: number, rejected: (count: number) => void) {
  const files: File[] = [];
  for (const uri of uris) {
    if (files.length >= available) break;
    try {
      const url = new URL(uri);
      if (url.protocol !== "file:" || url.host) continue;
      const path = decodeURIComponent(url.pathname).replace(/^\/([a-z]:\/)/i, "$1");
      const info = await stat(path);
      if (!info.isFile() || !info.size || info.size > maxSize) continue;
      files.push(new File([await readFile(path)], path.split(/[\\/]/).pop()!));
    } catch { /* Keep valid siblings if a path is missing or permission was denied. */ }
  }
  rejected(uris.length - files.length);
  return files;
}

function throttle(abort: AbortSignal) {
  return new Promise<void>(resolve => {
    function done() {
      clearTimeout(id);
      abort.removeEventListener("abort", done);
      resolve();
    }
    const id = setTimeout(done, 115);
    abort.addEventListener("abort", done);
    if (abort.aborted) done();
  });
}

// Read, write, compare, remove. Only a single encoded chunk per worker is held in local storage.
async function verify(file: File, work: TransferWork, online: () => boolean) {
  const key = uniqueKey();
  for (let offset = 0; offset < file.size; offset += chunk) {
    await work.checkpoint();
    if (!online()) throw new Error("offline");
    if (file.size > chunk) await throttle(work.signal);
    await work.checkpoint();
    if (!online()) throw new Error("offline");
    const bytes = await file.slice(offset, offset + chunk).bytes();
    let binary = "";
    for (let i = 0; i < bytes.length; i += 512) binary += String.fromCharCode(...bytes.subarray(i, i + 512));
    await Storage.setItem(key, btoa(binary));
    try {
      const stored = await Storage.getItem(key);
      if (stored === null || atob(stored) !== binary) throw new Error("mismatch");
    } finally {
      await Storage.removeItem(key);
    }
    await work.checkpoint();
    work.report(offset + bytes.length);
  }
}

function Transfers(props: { visible: boolean }) {
  const { t, card, title, note } = panel();
  const page = usePageActive();
  const windowInfo = useWindowInfo();
  const online = signal(true);
  const collapsed = signal(false);
  const selected = signal<number[]>([]);
  const rejected = signal(0);
  const unread = signal(0);
  const hover = signal(false);
  const focused = signal(false);
  const queue = useTransferQueue({ onFinish: entry => {
    if (entry.status() === "completed") unread.update(n => n + 1);
  } });
  effect(() => {
    if (!unread() || hover() || focused() || !props.visible || !page() || lifecycle() === "background") return;
    const host = windowInfo.state;
    if (host && (!host.visible || host.minimized || !host.focused)) return;
    const timer = setTimeout(() => unread.set(0), 7000);
    return () => clearTimeout(timer);
  });
  const summary = queue.summary;
  const items = queue.entries;
  const settled = (item: TransferEntry) => ["failed", "completed", "cancelled"].includes(item.status());
  const eligible = () => items().filter(settled).map(item => item.id);
  const allSelected = () => !!selected().length && selected().length === eligible().length;
  const remove = (ids: number[]) => {
    if (queue.remove(ids)) selected.set([]);
  };
  const add = (files: File[]) => {
    for (const file of files.slice(0, limit - items().length)) {
      queue.enqueue({ name: file.name, total: file.size, run: work => verify(file, work, online) });
    }
  };
  const samples = () => add([
    new File([new Uint8Array(384 * 1024).fill(69)], "telemetry.bin"),
    new File(["2026-12-31,144,220,76\n".repeat(15360)], "samples.csv"),
    new File(["# Maomi UI\n\n本地校验。\n".repeat(2200)], "notes.md"),
  ]);
  const percent = () => summary().total ? summary().bytes / summary().total! * 100 : 0;
  const state = () => t("已完成 ", "Completed ") + summary().completed + " / " + items().length;
  return (
    <View style={{ gap: 12, width: "100%" }} testID="transfer-page">
      <View style={card()}>
        <View style={row}>
          <Text style={{ ...title(), flexGrow: 1 }}>{t("本地传输校验", "Local transfer verification")}</Text>
          <Button testID="transfer-samples" size="small" label={t("添加三份样本", "Add three samples")}
            disabled={!online() || items().length > limit - 3} onPress={samples} />
          <Button testID="transfer-network" size="small" appearance="secondary"
            label={online() ? t("模拟断线", "Disconnect") : t("恢复连接", "Reconnect")} onPress={() => online.set(!online())} />
          <Button testID="transfer-retry" size="small" appearance="secondary" disabled={!online() || !summary().failed}
            label={t("仅重试失败项", "Retry failed")} onPress={() => { selected.set([]); queue.retryFailed(); }} />
        </View>
        <Text style={note()}>{t("仅用测试文件。分块写入本机临时存储，读回并清除。每份最多 1 MiB，最多 8 份，不上传。",
          "Test files only. Chunks are written, checked and removed locally. No uploads. Up to 8 files of 1 MiB each.")}</Text>
        <FileUpload testID="transfer-picker" drag multiple showList={false} value={[]} onChange={add}
          resolveFiles={uris => resolveFiles(uris, limit - items().length, rejected.set)} disabled={!online() || items().length >= limit}
          maxFiles={limit - items().length} maxSize={maxSize} beforeUpload={file => file.size > 0} />
        <If when={rejected() > 0}>
          <View style={row}>
            <Text testID="transfer-rejected" role="alert" style={{ ...note(), color: token("destructive"), flex: 1 }}>
              {t("已跳过 ", "Skipped ") + rejected() + t(" 项。请检查读取权限、文件大小及剩余位置。", " items. Check permissions, file sizes and available slots.")}
            </Text>
            <Button size="small" variant="text" label={t("知道了", "Dismiss")} onPress={() => rejected.set(0)} />
          </View>
        </If>
        <View style={row}>
          <Text testID="transfer-summary" style={title()}>{state()}</Text>
          <View style={{ flex: 1, minWidth: 100 }}>
            <Progress value={percent()} size="small" status={summary().failed ? "failed" : "idle"} />
          </View>
          <Text style={note()}>{Math.floor(percent()) + "%  ·  " + (summary().speed / 1024).toFixed(1) + " KiB/s"}</Text>
          <Text testID="transfer-link" style={{ ...note(), color: token(online() ? "chart-2" : "destructive") }}>
            {online() ? t("模拟在线", "Simulated online") : t("模拟离线", "Simulated offline")}
          </Text>
          <Button testID="transfer-collapse" size="small" variant="text" expanded={!collapsed()}
            label={collapsed() ? t("展开队列", "Expand") : t("收起队列", "Collapse")} onPress={() => collapsed.set(!collapsed())} />
        </View>
        <If when={items().length > 0}>
          <Text testID="transfer-counts" style={note()}>
            {t("运行 ", "Running ") + summary().running + t("   排队 ", "   Queued ") + summary().queued
              + t("   暂停 ", "   Paused ") + summary().paused + t("   失败 ", "   Failed ") + summary().failed
              + t("   取消 ", "   Cancelled ") + summary().cancelled
              + (summary().remainingSeconds === undefined ? "" : t("   预计剩余 ", "   Remaining ≈ ") + summary().remainingSeconds + " s")}
          </Text>
        </If>
      </View>
      {unread() > 0 ? (
        <View style={{ ...row, padding: 10, backgroundColor: token("accent"), borderRadius: 8 }}
          onMouseEnter={() => hover.set(true)} onMouseLeave={() => hover.set(false)}
          onFocusIn={() => focused.set(true)} onFocusOut={() => focused.set(false)}>
          <Text style={{ ...title(), flexGrow: 1 }} accessibilityLiveRegion="polite" testID="transfer-notice">
            {t("校验通过 · ", "Verified · ") + unread()}
          </Text>
          <Button label={t("标记已读", "Mark read")} size="small" variant="text" onPress={() => unread.set(0)} />
        </View>
      ) : null}
      <If when={!collapsed()}>
        <View style={card()}>
          <View style={row}>
            <Text style={{ ...title(), flexGrow: 1 }}>{t("队列", "Queue") + " · " + items().length}</Text>
            <Button testID="transfer-select-all" size="small" appearance="secondary" disabled={!eligible().length}
              label={allSelected() ? t("取消全选", "Deselect all") : t("全选已结束项", "Select settled")}
              onPress={() => selected.set(allSelected() ? [] : eligible())} />
            <Button testID="transfer-remove" size="small" appearance="secondary" label={t("移除选中记录", "Remove selected")}
              disabled={!selected().length} onPress={() => remove(selected())} />
            <Button testID="transfer-undo" size="small" appearance="secondary" label={t("撤销移除", "Undo")}
              disabled={!queue.undoCount() || queue.undoCount() + items().length > limit} onPress={queue.undo} />
          </View>
          <Text style={note()}>{items().length ? t("拖动序号调整显示位置。仅清除已结束的记录，保留原文件。",
            "Drag a number to reorder records. Removing a settled entry keeps the original file.") :
            t("暂无任务。拖入文件，或从样本开始。", "No tasks. Drop files or add samples to start.")}</Text>
          <DragDropProvider>
            <If when={eligible().length > 0}>
              <DropZone id="history" testID="transfer-bin" label={t("记录回收站", "Remove history")} accept="record"
                canDrop={({ value }) => eligible().includes(Number(value))} overClass="bg-accent rounded-md"
                onDrop={({ value }) => remove([Number(value)])}>
                <View style={{ borderWidth: 1, borderColor: token("border"), borderRadius: 6, padding: 8 }}>
                  <Text style={note()}>{t("记录回收站 · 拖入已结束项，可撤销", "Drop a settled record here to remove it. Undo is available.")}</Text>
                </View>
              </DropZone>
            </If>
            <Each of={items()} key={(item: TransferEntry) => item.id}>{(entry, index) => {
              const id = entry().id;
              const key = "transfer-" + id;
              return (
                <DropZone id={key} testID={key + "-target"} label={t("移动至 ", "Move to ") + entry().name}
                  accept="record" overClass="bg-accent rounded-md" onDrop={({ value }) => queue.move(Number(value), id)}>
                  <View style={{ ...row, paddingVertical: 7, borderTopWidth: 1, borderColor: token("border") }}>
                    <Draggable type="record" value={id} testID={key + "-handle"} label={t("移动 ", "Move ") + entry().name}>
                      <Text style={{ ...note(), padding: 6, backgroundColor: token("muted"), borderRadius: 6 }}>
                        {"⠿  " + (index() + 1)}
                      </Text>
                    </Draggable>
                    <Button size="small" variant="text" label="↑" testID={key + "-up"} disabled={index() === 0}
                      accessibilityLabel={t("上移 ", "Move up ") + entry().name}
                      onPress={() => queue.move(id, items()[index() - 1].id)} />
                    <Button size="small" variant="text" label="↓" testID={key + "-down"} disabled={index() === items().length - 1}
                      accessibilityLabel={t("下移 ", "Move down ") + entry().name}
                      onPress={() => queue.move(id, items()[index() + 1].id)} />
                    <Checkbox testID={key + "-check"} accessibilityLabel={t("选择 ", "Select ") + entry().name}
                      disabled={!settled(entry())} checked={selected().includes(id)}
                      onChange={checked => selected.update(ids => checked ? [...ids, id] : ids.filter(key => key !== id))} />
                    <View style={{ flex: 1, minWidth: 172 }}>
                      <TransferItem name={entry().name} testID={key} status={entry().status()} completed={entry().bytes()}
                        total={entry().total} bytesPerSecond={entry().speed()} onPause={entry().pause} onResume={entry().resume}
                        onCancel={entry().cancel} onRetry={online() ? () => {
                          selected.update(ids => ids.filter(other => other !== id)); entry().retry();
                        } : undefined} error={String(entry().error()) === "Error: offline"
                          ? t("模拟连接中断，恢复后可重试。", "Connection interrupted. Reconnect to retry.")
                          : t("无法校验，请检查存储空间后重试。", "Verification failed. Check local storage and retry.")}
                        actions={settled(entry()) ? <Button size="small" variant="text" testID={key + "-remove"}
                          label={t("移除", "Remove")} accessibilityLabel={t("移除 ", "Remove ") + entry().name}
                          onPress={() => remove([id])} /> : undefined} />
                    </View>
                  </View>
                </DropZone>
              );
            }}</Each>
          </DragDropProvider>
        </View>
      </If>
    </View>
  );
}

function Connections(props: { visible: boolean; service?: DesktopSource; alertMs: number }) {
  const { t, note } = panel();
  const simulator = simulatedDevice(t);
  const local = localDevice(t);
  const current = signal(0);
  const sources = [simulator.source, local, ...(props.service ? [props.service] : [])];
  return (
    <View style={{ gap: 12 }}>
      <View style={row}>
        {sources.map((source, i) => (
          <Toggle testID={"source-" + i} pressed={current() === i} onPressedChange={() => current.set(i)}
            label={i === 0 ? t("模拟设备", "Simulation") : source.name} />
        ))}
        <Toggle testID="source-3" pressed={current() === 3} label={t("模拟蓝牙", "Bluetooth demo")} onPressedChange={() => current.set(3)} />
        <Toggle testID="source-4" pressed={current() === 4} label={t("模拟串口", "Serial demo")} onPressedChange={() => current.set(4)} />
      </View>
      <DeviceSetup visible={props.visible} selected={current()} alertMs={props.alertMs} />
      <View style={{ display: current() === 0 ? "flex" : "none", width: "100%", flexDirection: "column", alignItems: "stretch", gap: 8 }}>
        <Text style={note()}>{t("以下开关只影响模拟设备。暂停采样 2 秒后读数过期。", "These controls affect only the simulation. Samples expire after two seconds.")}</Text>
        <View style={row}>
          <Toggle testID="source-alert" size="small" label={t("高延迟", "Slow link")}
            pressed={simulator.alert()} onPressedChange={simulator.alert.set} />
          <Toggle testID="source-stall" size="small" label={t("暂停采样", "Pause readings")}
            pressed={simulator.stalled()} onPressedChange={simulator.stalled.set} />
          <Toggle testID="source-offline" size="small" label={t("断线", "Drop link")}
            pressed={simulator.offline()} onPressedChange={simulator.offline.set} />
          <Toggle testID="source-fail" size="small" label={t("发送故障", "Fail delivery")}
            pressed={simulator.fail()} onPressedChange={simulator.fail.set} />
          <Toggle testID="source-typing" size="small" label={t("对方输入", "Peer typing")}
            pressed={simulator.typing()} onPressedChange={simulator.typing.set} />
        </View>
      </View>
      <If when={current() === 1}>
        <Text style={note()}>{t("测量应用私有存储的写入和读回时间，消息校验后删除。系统网络类型来自宿主，消息不外发。",
          "Measures local storage writes and reads. Messages are checked and removed locally. Network type comes from the host.")}</Text>
      </If>
      {sources.map((source, i) => <View style={{ display: current() === i ? "flex" : "none", flexDirection: "column", width: "100%", alignItems: "stretch" }}>
        <DesktopConnectionPanel source={source} visible={props.visible && current() === i} testID={"link-" + i}
          intervalMs={i === 0 ? 400 : 1200} staleAfterMs={i === 0 ? 2000 : 5000} alertMs={props.alertMs} />
      </View>)}
    </View>
  );
}

export function DesktopStudio(props: {
  footer?: DemoFooter;
  service?: DesktopSource;
  notebook?: DesktopNotebook;
  onGuard?: (guard?: () => Promise<boolean>) => void;
} = {}) {
  const { t } = panel();
  const page = signal(0);
  const preferences = desktopPreferences();
  const palette = signal(false);
  const recent = signal<number[]>([]);
  const active = usePageActive();
  const labels = () => [t("文件传输", "Transfers"), t("编辑工作区", "Notes"), t("微交互", "Interactions"),
    t("连接与消息", "Connections"), t("快捷设置", "Settings"), t("桌面工具", "Tools")];
  function choose(i: number) {
    page.set(i);
    recent.update(list => [i, ...list.filter(item => item !== i)].slice(0, 3));
    palette.set(false);
  }
  effect(() => {
    if (!active()) return;
    return keymap.bind("mod+shift+k", () => palette.set(!palette()));
  });
  return (
    <View style={{ gap: 12 }} testID="desktop-studio">
      <View style={row}>
        {labels().map((label, i) =>
          <Toggle label={label} testID={"desktop-tab-" + i} pressed={page() === i} onPressedChange={() => choose(i)} />)}
        <Button label={t("快速查找 ", "Quick search ") + keymap.label("mod+shift+k")} testID="desktop-search" variant="text"
          onPress={() => palette.set(!palette())} />
      </View>
      <If when={palette()}>
        <Commands labels={labels()} recent={recent()} choose={choose} close={() => palette.set(false)} />
      </If>
      <View style={{ display: page() === 0 ? "flex" : "none", width: "100%", flexDirection: "column", alignItems: "stretch" }}><Transfers visible={page() === 0} /></View>
      <View style={{ display: page() === 1 ? "flex" : "none", width: "100%", flexDirection: "column", alignItems: "stretch" }}><DesktopWorkspace notebook={props.notebook} preferences={preferences} visible={page() === 1} onGuard={props.onGuard} /></View>
      {page() === 2 ? <DesktopMotion footer={props.footer} /> : null}
      <View style={{ display: page() === 3 ? "flex" : "none", width: "100%", flexDirection: "column", alignItems: "stretch" }}>
        <Connections visible={page() === 3} service={props.service} alertMs={preferences.values().alert} />
      </View>
      <View style={{ display: page() === 4 ? "flex" : "none", width: "100%", flexDirection: "column", alignItems: "stretch", gap: 12 }}>
        <DesktopSettings preferences={preferences} />
        <If when={page() === 4}>{props.footer?.("DesktopSettings")}</If>
        <If when={page() === 4}><PassphraseDemo /></If>
      </View>
      <DesktopTools visible={page() === 5} />
      <If when={page() === 0}>{props.footer?.("Transfers")}</If>
      <If when={page() === 1}>{props.footer?.("DesktopWorkspace")}</If>
      <If when={page() === 3}>{props.footer?.("Connections")}</If>
      <If when={page() === 4}>{props.footer?.("PassphraseDemo")}</If>
      <If when={page() === 5}>{props.footer?.("DesktopTools")}</If>
    </View>
  );
}

function Commands(props: { labels: string[]; recent: number[]; choose: (i: number) => void; close: () => void }) {
  const { card, t, note } = panel();
  const query = signal("");
  const settled = signal("");
  const busy = () => query().trim() !== settled();
  const keys = ["传输 transfer file", "便笺 note edit", "微交互 motion effect", "消息 设备 蓝牙 串口 connection message bluetooth serial",
    "设置 偏好 settings", "音量 麦克风 日历 资源 tools audio calendar metrics"];
  const results = () => {
    const q = settled().toLowerCase();
    if (!q && props.recent.length) return props.recent;
    return props.labels.map((_, i) => i).filter(i =>
      [props.labels[i], ...keys[i].split(" ")].some(word => word.toLowerCase().includes(q)));
  };
  effect(() => {
    const next = query().trim();
    const id = setTimeout(() => settled.set(next), 140);
    return () => clearTimeout(id);
  });
  function highlight(i: number) {
    const label = props.labels[i];
    const q = settled().toLowerCase();
    const term = [label, ...keys[i].split(" ")].find(word => word.toLowerCase().includes(q));
    const text = term && term !== label ? label + "  ·  " + term : label;
    const offset = text.toLowerCase().indexOf(q);
    if (!q || offset < 0) return <Text style={note()}>{text}</Text>;
    return <Text testID={"match-" + i} style={{ ...typography.body, color: token("foreground") }}>
      {text.slice(0, offset)}
      <Text style={{ fontWeight: "700", textDecorationLine: "underline" }}>{text.slice(offset, offset + q.length)}</Text>
      {text.slice(offset + q.length)}
    </Text>;
  }
  return <View style={card()}>
    <View style={row}>
      <Text style={{ ...note(), flexGrow: 1 }} testID="desktop-search-status">{busy() ? t("查找中…", "Searching…")
        : !results().length ? t("未找到命令", "No matching commands")
        : !settled() && props.recent.length ? t("最近使用", "Recent") : t("上下选择，回车执行", "Navigate ↑↓ and press Return")}</Text>
      <Button size="small" appearance="secondary" testID="desktop-clear" label={t("清空", "Clear")} onPress={() => query.set("")} />
      <Button size="small" variant="text" label="Esc" onPress={props.close} />
    </View>
    <Command query={query()} onQueryChange={query.set} testID="desktop-query" autoFocus loading={busy()} filterable={false}
      placeholder={t("命令或关键词", "Command or keyword")} onCancel={props.close}
      items={busy() ? [] : results().map(i => ({ id: String(i), label: props.labels[i] }))}
      renderItem={entry => highlight(Number(entry.id))}
      onSelect={id => { if (!busy() && results().includes(Number(id))) props.choose(Number(id)); }} />
  </View>;
}
