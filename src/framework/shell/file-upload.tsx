import { PlatformContext } from "../foundation/platform-context";
import { createPicker } from "../platform/controls";
import { bindControl } from "../ui/forms/form-binding";
import { useComponentStyles } from "../ui/design/component-styles";
import { cleanup, effect, signal, Text, token, View, type JSX, type PickedFile } from "nsh";
import { Button, TextField, type ButtonProps } from "../ui/controls/controls";
import { fieldFeedback, type FieldProps } from "../ui/controls/field-feedback";
import { useI18n, type FrameworkMessageKey } from "../ui/design/i18n";
import { compressImage, type ImageCompressionOptions } from "../platform/images/image-compression";
import { Progress, type ProgressProps } from "../ui/controls/inputs";
import { Tooltip } from "../ui/composites/composites";
import { FileVisual, getFileKind, type FileIconRenderer, type FileKind, type FilePreviewMode } from "../ui/composites/file-visual";
import { tw } from "../ui/design/tailwind";
import { typography } from "../ui/design/theme";

export type FileUploadListType = "text" | "picture" | "picture-card" | "picture-circle";

export interface FileUploadContext {
  signal: AbortSignal;
  reportProgress: (percent: number) => void;
}

export interface FileUploadItem {
  file: File;
  kind: FileKind;
  thumbnail: () => JSX.Element;
  index: number;
  disabled: boolean;
  remove: () => void;
}

export interface FileUploadProps extends FieldProps, Pick<ButtonProps, "color" | "size" | "variant"> {
  label?: string;
  uploadLabel?: string;
  triggerClass?: string;
  itemClass?: string;
  dropClass?: string;
  listType?: FileUploadListType;
  previewMode?: FilePreviewMode;
  renderIcon?: FileIconRenderer;
  showList?: boolean;
  renderItem?: (item: FileUploadItem) => JSX.Element;
  drag?: boolean;
  pastable?: boolean;
  /** Native drops and some paste sources provide local URIs instead of bytes. */
  resolveFiles?: (uris: readonly string[]) => Promise<readonly File[]>;
  multiple?: boolean;
  /** Allowed file extensions, e.g. [".pdf", "png"]. */
  accept?: readonly string[];
  maxFiles?: number;
  /** Maximum bytes per file, checked by the picker before reading. */
  maxSize?: number;
  value?: readonly File[];
  defaultValue?: readonly File[];
  onChange?: (files: File[]) => void;
  /** Return false to reject a file or a File to replace it before it enters the list. */
  beforeUpload?: (file: File) => boolean | File | Promise<boolean | File>;
  /** Compress static PNG/JPEG files after beforeUpload, before preview and submission. */
  compress?: boolean | ImageCompressionOptions;
  onPreview?: (file: File) => void;
  onRemove?: (file: File) => boolean | void;
  autoUpload?: boolean;
  progress?: Pick<ProgressProps, "color" | "size" | "variant" | "steps" | "formatPercent" | "indicatorClass" | "trackClass">;
  onUpload?: (files: readonly File[], context: FileUploadContext) => Promise<void> | void;
  onError?: (error: unknown) => void;
}

function fileSize(bytes: number) {
  if (bytes < 1024) return bytes + " B";
  if (bytes < 1048576) return (bytes / 1024).toFixed(1) + " KiB";
  return (bytes / 1048576).toFixed(1) + " MiB";
}

function asPicked(file: File): PickedFile {
  return { file, name: file.name, size: file.size, type: file.type, status: "read" };
}

type UploadIssue = { key: Extract<FrameworkMessageKey, `file.${string}`>; params?: Record<string, unknown> };

const cardWidth = 132;

export function FileUpload(source: FileUploadProps) {
  const props = bindControl(useComponentStyles("FileUpload", source, "triggerClass", "itemClass", "dropClass", "errorClass"), []);
  const picker = PlatformContext()?.picker ?? createPicker();
  const i18n = useI18n();
  const field = fieldFeedback(props);
  const draft = signal<readonly File[]>(props.defaultValue ?? []);
  const files = () => props.value ?? draft();
  const busy = signal<"pick" | "upload" | null>(null);
  const result = signal<"idle" | "uploaded" | "failed" | "cancelled">("idle");
  const percent = signal<number | undefined>(undefined);
  const issues = signal<UploadIssue[]>([]);
  const dragging = signal(false);
  const locked = () => !!props.disabled || busy() !== null;
  const limit = () => props.multiple ? props.maxFiles ?? 100 : 1;
  const full = () => !!props.multiple && files().length >= limit();
  const extensions = () => (props.accept ?? []).map(ext => ext.trim().toLowerCase().replace(/^\*?\./, ""));
  const label = () => props.label ?? i18n.t("file.choose");
  const card = () => props.listType === "picture-card" || props.listType === "picture-circle";
  // Initial values and external changes are not user requests to send files.
  const pending = new WeakSet<File>();
  const lifetime = new AbortController();
  let disposed = false;
  let active: AbortController | undefined;
  cleanup(() => { disposed = true; lifetime.abort(); active?.abort(); });
  effect(() => {
    files();
    result.set("idle");
  });

  function change(next: File[]) {
    if (props.value === undefined) draft.set(next);
    props.onChange?.(next);
  }

  function remove(index: number) {
    if (locked() || props.onRemove?.(files()[index]) === false) return;
    issues.set([]);
    change(files().filter((_, i) => i !== index));
  }

  function validate(name: string, size: number): UploadIssue | undefined {
    if (size > (props.maxSize ?? 512 * 1024 * 1024)) return { key: "file.tooLarge", params: { name } };
    const allowed = extensions();
    if (allowed.length && !allowed.some(ext => name.toLowerCase().endsWith("." + ext))) {
      return { key: "file.type", params: { name } };
    }
  }

  // Selection, paste and drop share one validation and transformation path.
  async function receive(source: () => Promise<PickedFile[]>, picker = false) {
    if (locked() || full()) return;
    busy.set("pick");
    const incoming: File[] = [];
    const errors: UploadIssue[] = [];
    let opening = picker;
    try {
      const picked = await source();
      if (disposed || props.disabled || !picked.length) return;
      opening = false;
      const free = limit() - (props.multiple ? files().length : 0);
      for (const { file, name, size } of picked) {
        if (incoming.length >= free) {
          errors.push({ key: "file.limit", params: { count: limit() } });
          break;
        }
        const issue = validate(name, size);
        if (!file || issue) {
          errors.push(issue ?? { key: "file.tooLarge", params: { name } });
          continue;
        }
        let checked;
        try {
          checked = props.beforeUpload ? await props.beforeUpload(file) : true;
        } catch (error) {
          if (disposed) return;
          props.onError?.(error);
          checked = false;
        }
        if (disposed || props.disabled) return;
        if (checked === false) {
          errors.push({ key: "file.reject", params: { name } });
          continue;
        }
        let ready = checked === true ? file : checked;
        const compression = props.compress;
        if (compression) {
          try {
            ready = await compressImage(ready, compression === true ? {} : compression, lifetime.signal);
          } catch (error) {
            if (disposed || props.disabled) return;
            errors.push({ key: "file.compressError", params: { name } });
            props.onError?.(error);
            continue;
          }
          if (disposed || props.disabled) return;
        }
        const problem = validate(ready.name, ready.size);
        if (problem) errors.push(problem);
        else incoming.push(ready);
      }
    } catch (error) {
      if (!disposed) {
        issues.set([{ key: opening ? "file.pickError" : "file.readError" }]);
        props.onError?.(error);
      }
      return;
    } finally {
      if (!disposed) busy.set(null);
    }
    if (disposed || props.disabled) return;
    issues.set(errors);
    if (!incoming.length) return;
    const base = props.multiple ? files() : [];
    const next = [...base, ...incoming.slice(0, Math.max(0, limit() - base.length))];
    if (next.length === base.length) return;
    change(next);
    // A controlled parent may veto the change. Never submit a rejected file.
    if (props.autoUpload && props.onUpload) {
      const accepted = incoming.filter(file => files().includes(file));
      if (!accepted.length) return;
      accepted.forEach(file => pending.add(file));
      void upload();
    }
  }

  function pick() {
    const allowed = extensions();
    void receive(async () => {
      const selection = await picker.files({
        multiple: props.multiple ?? false,
        limit: props.multiple ? Math.min(100, limit() - files().length) : 1,
        maxSize: props.maxSize,
        filters: allowed.length ? [{ name: allowed.join(", "), extensions: allowed }] : [],
      });
      if (selection.ok) return selection.value;
      if (selection.reason === "cancelled") return [];
      throw selection.error ?? selection;
    }, true);
  }

  function receiveExternal(picked: PickedFile[], uris: string[]) {
    if (locked() || full()) return;
    if (!picked.length && !(uris.length && props.resolveFiles)) {
      issues.set([{ key: "file.noFiles" }]);
      return;
    }
    void receive(async () => picked.length ? picked : (await props.resolveFiles!(uris)).map(asPicked));
  }

  function cancel() {
    const request = active;
    if (!request) return;
    active = undefined;
    result.set("cancelled");
    busy.set(null);
    request.abort();
  }

  async function upload() {
    if (locked() || !props.onUpload || !files().length || result() === "uploaded") return;
    const snapshot = files();
    const batch = props.autoUpload ? snapshot.filter(file => pending.has(file)) : [...snapshot];
    if (!batch.length) return;
    const request = new AbortController();
    active = request;
    const current = () => !disposed && active === request && files() === snapshot;
    busy.set("upload");
    result.set("idle");
    percent.set(undefined);
    try {
      await props.onUpload(batch, {
        signal: request.signal,
        reportProgress(value) {
          if (current() && Number.isFinite(value)) percent.set(Math.max(0, Math.min(100, value)));
        },
      });
      if (current()) {
        batch.forEach(file => pending.delete(file));
        result.set("uploaded");
      }
    } catch (error) {
      if (current()) {
        result.set("failed");
        props.onError?.(error);
      }
    } finally {
      if (!disposed && active === request) {
        active = undefined;
        busy.set(null);
      }
    }
  }

  function row(file: File, index: number) {
    const thumbnail = () => <FileVisual file={file} mode={props.previewMode} renderIcon={props.renderIcon}
      size={card() ? 80 : props.listType === "picture" ? 40 : 24} circle={props.listType === "picture-circle"} />;
    if (props.renderItem) return props.renderItem({ file, index, kind: getFileKind(file), thumbnail,
      get disabled() { return locked(); }, remove: () => remove(index) });
    return (
      <View class={tw(props.itemClass)} style={{ flexDirection: card() ? "column" : "row",
        width: card() ? cardWidth : undefined, gap: 6, alignItems: "center", backgroundColor: token("muted"),
        borderRadius: token("radius"), paddingHorizontal: 8, paddingVertical: card() ? 10 : 4 }}>
        {thumbnail()}
        <View style={{ flex: card() ? undefined : 1, maxWidth: "100%", minWidth: 0, gap: 2,
          alignItems: card() ? "center" : "stretch" }}>
          <Text tooltip={<Tooltip label={file.name} maxWidth={cardWidth} />}
            style={{ ...typography.body, color: token("foreground"), textAlign: card() ? "center" : "start",
              maxWidth: "100%", numberOfLines: 1, textOverflow: "ellipsis-middle" }}>{file.name}</Text>
          {props.listType && props.listType !== "text"
            ? <Text style={{ ...typography.caption, color: token("muted-foreground") }}>{fileSize(file.size)}</Text> : null}
        </View>
        {!props.listType || props.listType === "text"
          ? <Text style={{ ...typography.caption, color: token("muted-foreground") }}>{fileSize(file.size)}</Text> : null}
        <View style={{ flexDirection: "row", alignItems: "center" }}>
          {props.onPreview ? <Button label={i18n.t("file.preview")} size="small" variant="text"
            accessibilityLabel={i18n.t("file.previewName", { name: file.name })} disabled={props.disabled}
            onPress={() => props.onPreview?.(file)} /> : null}
          <Button label={i18n.t("file.remove")} accessibilityLabel={i18n.t("file.removeName", { name: file.name })}
            size="small" color="danger" variant="text" disabled={locked()} onPress={() => remove(index)} />
        </View>
      </View>
    );
  }

  function trigger() {
    return <Button testID={props.testID} label={label()} accessibilityLabel={props.accessibilityLabel ?? label()}
      class={props.triggerClass} variant={props.variant ?? "outlined"} color={props.color} size={props.size}
      disabled={locked() || full()} loading={busy() === "pick"} onPress={pick} />;
  }

  const retry = () => result() === "failed" || result() === "cancelled";
  return (
    <View ref={node => props.fieldRef?.(node)} onFocusOut={props.onBlur} role="group" class={tw(props)} style={{ gap: 8 }} accessibilityLabel={props.accessibilityLabel}
      accessibilityDescribedBy={field.describedBy()} accessibilityState={{ ...field.state(), busy: !!busy() || props.validating }}>
      {props.drag ? (
        <View class={tw(props.dropClass)} testID={props.testID && props.testID + "-drop"}
          onFileDragEnter={() => dragging.set(!locked() && !full())} onFileDragLeave={() => dragging.set(false)}
          onFileDrop={event => { dragging.set(false); receiveExternal(event.files, event.uris); }}
          style={{ gap: 8, padding: 16, alignItems: "center", borderStyle: "dashed", borderWidth: 1,
            borderColor: token(dragging() ? "primary" : "border"), borderRadius: token("radius"),
            backgroundColor: token(dragging() ? "accent" : "muted") }}>
          <Text style={{ ...typography.body, color: token("foreground") }}>
            {i18n.t(dragging() ? "file.drop" : "file.drag")}
          </Text>
          {trigger()}
        </View>
      ) : null}
      {props.pastable ? <TextField testID={props.testID && props.testID + "-paste"} value=""
        placeholder={i18n.t("file.paste")} accessibilityLabel={i18n.t("file.paste")}
        pasteBehavior="report" pasteMaxSize={props.maxSize} disabled={locked() || full()}
        onPaste={event => receiveExternal([...event.files.map(asPicked),
          ...event.tooLarge.map(item => ({ ...item, file: null, status: "tooLarge" as const }))], event.uris)} /> : null}
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8, alignItems: "center" }}>
        {!props.drag ? trigger() : null}
        {props.onUpload && (!props.autoUpload || retry()) ? (
          <Button label={retry() ? i18n.t("file.retry") : props.uploadLabel ?? i18n.t("file.upload")}
            disabled={locked() || !files().length || result() === "uploaded"} loading={busy() === "upload"}
            size={props.size} onPress={() => void upload()} />
        ) : null}
        {busy() === "upload" ? <Button variant="text" label={i18n.t("file.cancel")} onPress={cancel} /> : null}
        {result() === "uploaded" || result() === "cancelled" ? (
          <Text accessibilityLiveRegion="polite" style={{ ...typography.body, color: token("primary") }}>
            {i18n.t(result() === "uploaded" ? "file.uploaded" : "file.cancelled")}
          </Text>
        ) : null}
      </View>
      {busy() === "upload" ? <Progress {...props.progress} label={i18n.t("file.uploading")}
        value={percent()} indeterminate={percent() === undefined} showPercent={percent() !== undefined} /> : null}
      {props.showList !== false && files().length ? (
        <View style={{ flexDirection: card() ? "row" : "column", flexWrap: card() ? "wrap" : "nowrap", gap: 8 }}>
          {files().map(row)}
        </View>
      ) : null}
      {issues().length || result() === "failed" ? (
        <Text role="alert" class={tw(props.errorClass)} style={{ ...typography.caption, color: token("destructive") }}>
          {result() === "failed" ? i18n.t("file.uploadError") : issues().map(issue => i18n.t(issue.key, issue.params)).join("\n")}
        </Text>
      ) : null}
      {field.message()}
    </View>
  );
}
