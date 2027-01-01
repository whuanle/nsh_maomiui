import { readFile, stat, writeFile } from "fs/promises";
import { fileURLToPath } from "url";
import { computed, signal, Storage } from "nsh";
import { AlertDialog } from "nsh/base";
import { FileDialog } from "nsh/desktop";
import { useTransferQueue, type TransferEntry, type TransferWork } from "maomi-ui-designs/desktop";

export const capacity = 8;
export const maxSize = 1024 * 1024;
const block = 16 * 1024;
export const samples = [
  new File(["13:20,26.3,64,1012\n".repeat(32000)], "北岸观测站.csv"),
  new File([new Uint8Array(384 * 1024).fill(142)], "传感器快照.bin"),
  new File(["## 交接记录\n设备已归档。\n".repeat(2304)], "交接记录.md"),
];

export const settled = (item: TransferEntry) => ["failed", "completed", "cancelled"].includes(item.status());
export const size = (bytes: number) => bytes >= 1048576 ? (bytes / 1048576).toFixed(2) + " MiB"
  : bytes >= 1024 ? (bytes / 1024).toFixed(1) + " KiB" : Math.round(bytes) + " B";

// Round-trip one chunk through private storage. A retry always constructs a fresh destination.
async function transfer(file: File, work: TransferWork, connected: () => boolean, paced: () => boolean) {
  const key = "transfer.block." + Date.now() + "." + Math.random().toString(36).slice(2);
  const output = new Uint8Array(file.size);
  for (let start = 0; start < file.size; start += block) {
    await work.checkpoint();
    if (paced() && file.size > block) await new Promise<void>(resolve => setTimeout(resolve, 110));
    await work.checkpoint();
    if (!connected()) throw Error("offline");
    const bytes = await file.slice(start, start + block).bytes();
    let raw = "";
    for (let i = 0; i < bytes.length; i += 512) raw += String.fromCharCode(...bytes.subarray(i, i + 512));
    await Storage.setItem(key, btoa(raw));
    try {
      const stored = await Storage.getItem(key);
      if (stored === null) throw Error("missing");
      const decoded = atob(stored);
      if (decoded !== raw) throw Error("mismatch");
      for (let i = 0; i < bytes.length; i++) output[start + i] = decoded.charCodeAt(i);
    } finally {
      await Storage.removeItem(key);
    }
    await work.checkpoint();
    work.report(start + bytes.length);
  }
  return output;
}

export function useTransfers() {
  const connected = signal(true);
  const paced = signal(true);
  const unread = signal(0);
  const notice = signal("");
  const saving = signal<number | null>(null);
  const checked = signal<number[]>([]);
  const copies = new WeakMap<TransferEntry, Uint8Array>();
  const queue = useTransferQueue({ concurrency: 2, onFinish(item) {
    if (item.status() === "completed") unread.update(count => count + 1);
  } });
  const { entries, summary } = queue;
  const selectable = computed(() => entries().filter(settled).map(item => item.id));
  const percent = () => summary().total ? Math.floor(summary().bytes / summary().total! * 100) : 0;
  const slots = () => capacity - entries().length;
  const add = (files: readonly File[]) => {
    if (!connected()) return;
    for (const file of files.slice(0, slots())) {
      const item: TransferEntry = queue.enqueue({ name: file.name, total: file.size, async run(work) {
        const bytes = await transfer(file, work, connected, paced);
        await work.checkpoint();
        copies.set(item, bytes);
      } });
    }
  };

  async function resolveFiles(uris: readonly string[]) {
    const files: File[] = [];
    for (const uri of uris) {
      if (files.length >= slots()) break;
      try {
        const url = new URL(uri);
        if (url.protocol !== "file:" || url.host) continue;
        const path = fileURLToPath(uri);
        const info = await stat(path);
        if (!info.isFile() || !info.size || info.size > maxSize) continue;
        files.push(new File([await readFile(path)], path.split(/[\\/]/).at(-1)!));
      } catch { /* Keep the rest of a mixed drop. */ }
    }
    const skipped = uris.length - files.length;
    notice.set(skipped ? "跳过 " + skipped + " 项。请检查容量、文件大小或改用文件选择器授权。" : "");
    return files;
  }

  async function save(item: TransferEntry) {
    const copy = copies.get(item);
    if (saving() !== null || !copy || item.status() !== "completed") return;
    saving.set(item.id);
    notice.set("");
    try {
      const name = item.name.split(/[\\/]/).at(-1)!;
      const path = await FileDialog.saveFile({ fileName: "副本-" + name });
      if (!path) return;
      await writeFile(path, copy);
      const saved = await readFile(path);
      if (saved.length !== copy.length || !saved.every((byte, index) => byte === copy[index])) throw Error("mismatch");
      notice.set("已保存并核对 " + path.split(/[\\/]/).at(-1));
    } catch { notice.set("未能保存并核对副本。请检查文件和目标位置后重试。"); }
    finally { saving.set(null); }
  }

  async function beforeQuit(notesGuard?: () => Promise<boolean>) {
    if (saving() !== null) return false;
    if (entries().some(item => !settled(item))) {
      const answer = await AlertDialog.show({
        title: "仍有任务未结束",
        description: "退出会停止当前传输，并清空本次队列。已另存的副本不受影响。",
        actions: [{ id: "stay", label: "继续传输", role: "cancel" },
          { id: "quit", label: "停止并退出", role: "destructive" }],
      });
      if (answer.action !== "quit") return false;
    }
    if (notesGuard && !await notesGuard()) return false;
    const pending = entries().filter(item => !settled(item));
    for (const item of pending) item.cancel();
    await Promise.all(pending.map(item => item.done()));
    return true;
  }

  return {
    ...queue, connected, paced, unread, checked, selectable, percent, slots, saving, notice, resolveFiles, add, save, beforeQuit,
    addSamples() { add(samples); },
    remove(ids: number[]) {
      if (queue.remove(ids)) { checked.set([]); unread.set(0); }
    },
    retry(item?: TransferEntry) {
      if (!connected()) return;
      checked.set([]);
      if (item) item.retry();
      else queue.retryFailed();
    },
  };
}

export type Transfers = ReturnType<typeof useTransfers>;
