import { readFile, stat } from "fs/promises";
import { batch, cleanup, effect, lifecycle, signal, Storage, Text, token, View } from "nsh";
import {
  Button, Checkbox, DragDropProvider, Draggable, DropZone, FileUpload, Progress, TextField, Toggle,
  typography, useI18n, usePageActive, useTheme, useWindowInfo,
} from "maomi-ui";
import { TypingIndicator } from "maomi-ui-designs";
import { AsyncActionButton, TransferItem, useDesktopMotionActive, useTransferQueue,
  type AsyncActionStatus, type TransferEntry, type TransferWork } from "maomi-ui-designs/desktop";
import { DesktopMotion } from "./desktop-motion";

const row = { flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: 8 } as const;
const maxSize = 1024 * 1024;
const limit = 8;
const chunk = 8192;
const uniqueKey = () => "maomi.desktop.probe." + Date.now() + "." + Math.random().toString(36).slice(2);

function panel() {
  const theme = useTheme();
  const i18n = useI18n();
  return {
    t: (zh: string, en: string) => i18n.locale().startsWith("zh") ? zh : en,
    card: () => ({ width: "100%" as const, padding: theme.metrics.panel, gap: 12, backgroundColor: theme.tokens.base, borderWidth: 1,
      borderColor: theme.tokens.border, borderRadius: 10 }),
    title: () => ({ ...typography.subtitle, fontWeight: "600" as const, color: theme.tokens.text }),
    note: () => ({ ...typography.body, color: theme.tokens.textSecondary }),
  };
}

async function resolveFiles(uris: readonly string[]) {
  const files: File[] = [];
  for (const uri of uris.slice(0, limit)) {
    const url = new URL(uri);
    if (url.protocol !== "file:" || url.host) throw new Error("Local files only");
    const path = decodeURIComponent(url.pathname).replace(/^\/([a-z]:\/)/i, "$1");
    const info = await stat(path);
    if (!info.isFile() || info.size > maxSize) throw new Error("Expected a local file up to 1 MiB");
    files.push(new File([await readFile(path)], path.split(/[\\/]/).pop()!));
  }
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
          resolveFiles={resolveFiles} disabled={!online() || items().length >= limit}
          maxFiles={limit - items().length} maxSize={maxSize} beforeUpload={file => file.size > 0} />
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
            <Button testID="transfer-remove" size="small" appearance="secondary" label={t("移除选中记录", "Remove selected")}
              disabled={!selected().length} onPress={() => remove(selected())} />
            <Button testID="transfer-undo" size="small" appearance="secondary" label={t("撤销移除", "Undo")}
              disabled={!queue.undoCount() || queue.undoCount() + items().length > limit} onPress={queue.undo} />
          </View>
          <Text style={note()}>{items().length ? t("拖动序号调整显示位置。仅清除已结束的记录，保留原文件。",
            "Drag a number to reorder records. Removing a settled entry keeps the original file.") :
            t("暂无任务。拖入文件，或从样本开始。", "No tasks. Drop files or add samples to start.")}</Text>
          <DragDropProvider>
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

function Workspace(props: { visible: boolean }) {
  const { t, card, title, note } = panel();
  const motion = useDesktopMotionActive();
  const current = signal(0);
  const offline = signal(false);
  const simulateFailure = signal(false);
  const tabs = ["Brief", "Notes"].map(name => {
    const draft = signal("");
    const saved = signal("");
    const status = signal<AsyncActionStatus>("idle");
    const key = "maomi.desktop.notes." + name;
    let disposed = false, version = 0;
    let timer: number | undefined;
    let pending = Promise.resolve();
    void Storage.getItem(key).then(value => {
      if (!disposed && version === 0) batch(() => { draft.set(value ?? ""); saved.set(value ?? ""); });
    }).catch(() => { if (!disposed) status.set("failed"); });
    function save() {
      if (timer !== undefined) clearTimeout(timer);
      const before = version, text = draft();
      status.set("running");
      pending = pending.then(async () => {
        if (disposed || before !== version) return;
        try {
          if (offline() || simulateFailure()) throw new Error();
          await Storage.setItem(key, text);
          if (!disposed) {
            saved.set(text);
            if (version === before) status.set("completed");
          }
        } catch {
          if (!disposed && version === before) status.set("failed");
        }
      });
    }
    cleanup(() => { disposed = true; if (timer !== undefined) clearTimeout(timer); });
    const edit = (value: string) => {
      version++;
      draft.set(value);
      status.set("idle");
      if (timer !== undefined) clearTimeout(timer);
      timer = setTimeout(save, 800);
    };
    return { name, draft, saved, status, save, edit };
  });
  const active = () => tabs[current()];
  return (
    <View style={card()}>
      <View style={row}>
        <Text style={{ ...title(), flexGrow: 1 }}>{t("本地便笺", "Local notes")}</Text>
        <Toggle testID="desktop-save-failure" label={t("模拟保存失败", "Simulate failure")} size="small"
          pressed={simulateFailure()} onPressedChange={simulateFailure.set} />
        <Toggle label={t("模拟离线", "Simulate offline")} size="small" pressed={offline()} onPressedChange={offline.set} />
      </View>
      <View style={row}>
        {tabs.map((tab, i) => <Toggle label={tab.name + (tab.draft() === tab.saved() ? "" : " •")}
          testID={"desktop-note-" + i} pressed={current() === i} onPressedChange={() => current.set(i)} />)}
      </View>
      {tabs.map((tab, i) => (
        <View style={{ display: current() === i ? "flex" : "none", width: "100%", flexDirection: "column", alignItems: "stretch" }}>
          <TextField testID={"desktop-draft-" + i} label={tab.name} multiline rows={5} maxLength={4000}
            placeholder={t("在此输入测试内容，停顿后自动保存到本机。", "Type sample text. Pausing saves locally.")}
            value={tab.draft()} onChange={tab.edit} />
        </View>
      ))}
      <View style={row}>
        <AsyncActionButton testID="desktop-save" label={t("保存", "Save")} status={active().status()}
          labels={{ completed: t("已保存", "Saved") }} onPress={() => active().save()} />
        <Text accessibilityLiveRegion="polite" style={note()}>{active().status() === "failed"
          ? t("保存失败，草稿保留。恢复连接或关闭故障模拟后重试。", "Save failed. Draft retained. Reconnect or disable the fault and retry.")
          : t("停止输入 800 ms 后自动保存", "Saves after 800 ms of inactivity")}</Text>
        {active().draft() !== active().saved() && active().status() === "idle" && !offline()
          ? <TypingIndicator testID="desktop-typing" active={props.visible && motion()} /> : null}
      </View>
    </View>
  );
}

export function DesktopStudio() {
  const { t } = panel();
  const page = signal(0);
  return (
    <View style={{ gap: 12 }} testID="desktop-studio">
      <View style={row}>
        {[t("文件传输", "Transfers"), t("编辑工作区", "Notes"), t("微交互", "Interactions")].map((label, i) =>
          <Toggle label={label} testID={"desktop-tab-" + i} pressed={page() === i} onPressedChange={() => page.set(i)} />)}
      </View>
      <View style={{ display: page() === 0 ? "flex" : "none", width: "100%", flexDirection: "column", alignItems: "stretch" }}><Transfers visible={page() === 0} /></View>
      <View style={{ display: page() === 1 ? "flex" : "none", width: "100%", flexDirection: "column", alignItems: "stretch" }}><Workspace visible={page() === 1} /></View>
      {page() === 2 ? <DesktopMotion /> : null}
    </View>
  );
}
