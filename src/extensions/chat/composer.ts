import { batch, Picker, signal } from "nsh";
import { compressImage, getFileKind } from "maomi-ui";
import type { FileReference, InputReference, MessageExtras, Maybe } from "./ai/index.ts";

export type Trigger = "/" | "@" | "$";
export interface Query {
  trigger: Trigger;
  query: string;
  start: number;
  end: number;
}
export interface Suggestion {
  kind: InputReference["kind"];
  id: string;
  label: string;
  token?: string;
  hint?: string;
  keywords?: string[];
}
export interface UploadContext {
  thumbnail?: File;
  signal: AbortSignal;
  progress: (percent: number) => void;
}
export interface UploadOptions {
  /** Optional disposal releases a newly prepared file when removed before submission. */
  upload(file: File, ctx: UploadContext): Promise<{ id: string; discard?: () => void }>;
  /** An application-specific rejection message, checked before creating a preview. */
  validate?: (file: File) => string | undefined;
  pick?: (kind: "file" | "image", limit: number) => Promise<readonly File[]>;
  candidates?: () => readonly FileReference[];
  thumbnail?: (file: FileReference) => string | undefined;
  /** Lets the host open its local preview from both a draft and a sent message. */
  onPreview?: (file: FileReference) => void;
  maxFiles?: number;
  maxBytes?: number;
  accept?: readonly string[];
  /** Hide the separate photo picker for text-only providers. */
  images?: boolean;
}
export interface ComposerOptions {
  files?: UploadOptions;
  items?: readonly Suggestion[];
  search?: (query: Query, signal: AbortSignal) => Maybe<readonly Suggestion[]>;
  onTrigger?: (query: Query | undefined) => void;
  onSelect?: (item: Suggestion, query: Query) => void | false;
  onError?: (error: unknown) => void;
}
export interface UploadItem {
  key: string;
  name: string;
  state: "uploading" | "ready" | "failed";
  percent: number;
  thumbnail?: string;
  ref?: FileReference;
}
export function matchTrigger(value: string, caret = value.length): Query | undefined {
  if (caret < 0 || caret > value.length) return;
  const left = value.slice(0, caret);
  const match = /(?:^|[\s（(，,。:：\u3400-\u9fff])([/@$])([^\s/@$，,。！？!?:：()（）]{0,80})$/u.exec(left);
  if (!match) return;
  const trigger = match[1] as Trigger;
  const rest = value.slice(caret).match(/^[^\s/@$，,。！？!?:：()（）]*/u)![0];
  return { trigger, query: match[2], start: caret - match[2].length - 1, end: caret + rest.length };
}
const matches = (item: Suggestion, t: Trigger) =>
  t === "@" ? item.kind === "mention" : t === "$" ? item.kind === "skill" : item.kind !== "mention";
const tokenOf = (item: Suggestion) =>
  item.token ?? (item.kind === "mention" ? "@" : item.kind === "skill" ? "$" : "/") + item.id;
export function createComposer(options: ComposerOptions = {}, initial?: MessageExtras) {
  const opts = options.files;
  const limit = Math.min(100, opts?.maxFiles ?? 8);
  const maxBytes = opts?.maxBytes ?? 20 * 1024 * 1024;
  const accepted = (name: string) =>
    !opts?.accept?.length ||
    opts.accept.some((ext) => name.toLowerCase().endsWith("." + ext.toLowerCase().replace(/^\*?\./, "")));
  const ready = (ref: FileReference): UploadItem => ({
    key: crypto.randomUUID(),
    name: ref.name,
    state: "ready",
    percent: 100,
    ref,
    thumbnail: opts?.thumbnail?.(ref),
  });
  const files = signal<UploadItem[]>((initial?.files ?? []).map(ready));
  const issue = signal("");
  const pending = new Map<string, { file: File; abort: AbortController }>();
  const previews = new Map<string, { url: string; file: File }>();
  const discards = new Map<string, () => void>();
  const picking = signal(false);
  let revision = 0,
    disposed = false;
  function update(key: string, patch: Partial<UploadItem>) {
    files.update((all) => all.map((item) => (item.key === key ? { ...item, ...patch } : item)));
  }
  function remove(key: string) {
    discards.get(key)?.();
    discards.delete(key);
    pending.get(key)?.abort.abort();
    pending.delete(key);
    const url = previews.get(key);
    if (url) URL.revokeObjectURL(url.url);
    previews.delete(key);
    files.update((all) => all.filter((item) => item.key !== key));
    issue.set("");
  }
  async function upload(key: string, file: File) {
    if (!opts || disposed) return;
    const abort = new AbortController();
    const signal = abort.signal;
    pending.set(key, { file, abort });
    const current = () => !disposed && !signal.aborted && pending.get(key)?.abort === abort;
    update(key, { state: "uploading", percent: 0 });
    let thumbnail = previews.get(key)?.file;
    if (getFileKind(file) === "image" && !previews.has(key)) {
      try {
        const thumb = await compressImage(file, { maxDimension: 128, quality: 0.76 }, signal);
        if (!current()) return;
        thumbnail = thumb;
        const url = URL.createObjectURL(thumb);
        previews.set(key, { url, file: thumb });
        update(key, { thumbnail: url });
      } catch (error) {
        if (current()) options.onError?.(error);
      }
    }
    if (!current()) return;
    try {
      const { id, discard } = await opts.upload(file, {
        signal,
        thumbnail,
        progress: (n) => {
          if (current() && Number.isFinite(n)) update(key, { percent: Math.round(Math.max(0, Math.min(n, 100))) });
        },
      });
      if (!current()) { discard?.(); return; }
      if (typeof id !== "string" || !id.trim() || id.length > 1024) throw Error("invalid_upload_id");
      if (discard) discards.set(key, discard);
      pending.delete(key);
      update(key, { state: "ready", percent: 100, ref: { id, name: file.name, mime: file.type, size: file.size } });
    } catch (error) {
      if (!current()) return;
      update(key, { state: "failed" });
      options.onError?.(error);
    }
  }
  function add(incoming: readonly (File | null)[]) {
    if (disposed || !opts) return;
    issue.set("");
    for (const file of incoming) {
      if (files().length >= limit) {
        issue.set("最多添加 " + limit + " 个附件");
        break;
      }
      if (!file || file.size > maxBytes) {
        issue.set("文件过大，未添加");
        continue;
      }
      if (!accepted(file.name)) {
        issue.set("不支持此文件类型");
        continue;
      }
      const rejection = opts.validate?.(file);
      if (rejection) {
        issue.set(rejection);
        continue;
      }
      const key = crypto.randomUUID();
      files.update((all) => [...all, { key, name: file.name, state: "uploading", percent: 0 }]);
      void upload(key, file);
    }
  }
  function attach(ref: FileReference) {
    if (!opts || disposed) return;
    if (files().some((f) => f.ref?.id === ref.id)) return;
    if (files().length >= limit || ref.size > maxBytes || !accepted(ref.name)) {
      issue.set("附件超出数量、大小或类型限制");
      return;
    }
    files.update((list) => [...list, ready(ref)]);
  }
  async function pick(kind: "file" | "image") {
    const room = limit - files().length;
    if (disposed || picking() || !opts || room <= 0) return;
    const stamp = revision;
    picking.set(true);
    try {
      const items = opts.pick
        ? await opts.pick(kind, room)
        : kind === "image"
          ? (await Picker.pickImages({ multiple: true, limit: room })).map((x) => x.file)
          : (
              await Picker.pickFiles({
                multiple: true,
                limit: room,
                maxSize: maxBytes,
                filters: opts.accept?.length
                  ? [{ name: "附件", extensions: opts.accept.map((x) => x.replace(/^\*?\./, "")) }]
                  : [],
              })
            ).map((x) => x.file);
      if (stamp === revision) add(items);
    } catch (error) {
      if (stamp === revision && (error as Error)?.name !== "AbortError") {
        issue.set("无法选择附件");
        options.onError?.(error);
      }
    } finally {
      if (stamp === revision) picking.set(false);
    }
  }
  const blocked = () => picking() || files().some((item) => item.state !== "ready");
  let selected = initial?.references.slice() ?? [];
  const query = signal<Query | undefined>(undefined);
  const items = signal<Suggestion[]>([]);
  const index = signal(0);
  const loading = signal(false);
  const failed = signal(false);
  let lookup: AbortController | undefined;
  function close() {
    lookup?.abort();
    lookup = undefined;
    const active = query();
    query.set(undefined);
    items.set([]);
    index.set(0);
    loading.set(false);
    failed.set(false);
    if (active) options.onTrigger?.(undefined);
  }
  async function suggest(value: string, start: number, end = start) {
    if (disposed) return;
    const q = start === end ? matchTrigger(value, start) : undefined;
    if (!q) {
      close();
      return;
    }
    if (JSON.stringify(q) === JSON.stringify(query())) return;
    lookup?.abort();
    const request = (lookup = new AbortController());
    const term = q.query.toLowerCase();
    const local = (options.items ?? []).filter(
      (s) =>
        matches(s, q.trigger) && [s.id, s.label, ...(s.keywords ?? [])].some((t) => t.toLowerCase().includes(term))
    );
    batch(() => {
      query.set(q);
      items.set(local);
      index.set(0);
      loading.set(!!options.search);
      failed.set(false);
    });
    options.onTrigger?.(q);
    if (!options.search) return;
    try {
      const found = await options.search(q, request.signal);
      if (request.signal.aborted) return;
      const combined = local.slice();
      for (const s of found)
        if (matches(s, q.trigger) && !combined.some((t) => s.kind === t.kind && s.id === t.id)) combined.push(s);
      items.set(combined);
    } catch (error) {
      if (!request.signal.aborted) {
        failed.set(true);
        options.onError?.(error);
      }
    } finally {
      if (!request.signal.aborted) loading.set(false);
    }
  }
  function choose(value: string, item = items()[index()]) {
    const q = query();
    if (disposed || !q || !item || value.slice(q.start, q.start + 1 + q.query.length) !== q.trigger + q.query)
      return;
    close();
    const insert = options.onSelect?.(item, q) !== false;
    const token = insert ? tokenOf(item) : "";
    if (token) selected = [...selected.filter((s) => s.token !== token), { id: item.id, kind: item.kind, token }];
    const head = value.slice(0, q.start) + token + (token ? " " : "");
    return { value: head + value.slice(q.end), caret: head.length };
  }
  function extras(text: string): MessageExtras {
    const present = (token: string) => {
      let pos = -1;
      while ((pos = text.indexOf(token, pos + 1)) !== -1) {
        if (
          (!pos || /[\s（(，,。:：\u3400-\u9fff]/u.test(text[pos - 1])) &&
          (pos + token.length === text.length || /[\s（(，,。:：！？!?）)]/u.test(text[pos + token.length]))
        )
          return true;
      }
      return false;
    };
    return {
      files: files().flatMap((item) => (item.ref ? [item.ref] : [])),
      references: selected.filter((s) => s.token && present(s.token)),
    };
  }
  function clear(submitted: boolean) {
    revision++;
    picking.set(false);
    close();
    // A submitted (including edited) message owns its files after the editor clears.
    if (submitted) discards.clear();
    for (const file of files()) remove(file.key);
    issue.set("");
    selected = [];
  }
  return {
    options,
    files: () => files(),
    blocked,
    full: () => files().length >= limit,
    maxBytes,
    issue: () => issue(),
    pick,
    add,
    attach,
    remove,
    retry(key: string) {
      const previous = pending.get(key);
      if (previous && files().some((x) => x.key === key && x.state === "failed")) {
        previous.abort.abort();
        void upload(key, previous.file);
      }
    },
    extras,
    query: () => query(),
    items: () => items(),
    index: () => index(),
    loading: () => loading(),
    failed: () => failed(),
    move(n: number) {
      const count = items().length;
      if (count) index.set((index() + count + n) % count);
    },
    suggest,
    close,
    choose,
    reset: () => clear(true),
    dispose(submitted = false) {
      disposed = true;
      clear(submitted);
    },
  };
}
export type ComposerController = ReturnType<typeof createComposer>;
/** Endpoint returns a durable file ID. Let fetch set the multipart boundary. */
export function multipartUpload(
  endpoint: string,
  headers?: () => Maybe<Record<string, string>>
): UploadOptions["upload"] {
  return async (file, ctx) => {
    const body = new FormData();
    body.append("file", file, file.name);
    const response = await fetch(endpoint, {
      method: "POST",
      headers: await headers?.(),
      body,
      signal: ctx.signal,
    });
    if (!response.ok) throw new Error("upload_failed");
    const data = (await response.json()) as { id?: unknown };
    if (typeof data?.id !== "string" || !data.id.trim()) throw new Error("invalid_upload_id");
    return { id: data.id };
  };
}
