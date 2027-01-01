import { cleanup, effect, keymap, signal, type JSX, type ViewStyle } from "nsh";
import { Button, FocusScope, Image, Scroll, Text, TextArea, View, typography, type FocusManager } from "maomi-ui";
import type { ComposerController, Suggestion, UploadItem } from "./composer";

export interface EditorProps {
  controller?: ComposerController;
  value: string;
  onChange: (value: string) => void;
  busy: boolean;
  disabled?: boolean;
  actions?: JSX.Element;
  composerStyle?: ViewStyle;
  composerFocusStyle?: ViewStyle;
  /** Opt into native line wrapping with a minimum of this many visible lines, up to five. */
  minRows?: number;
  footerStart?: JSX.Element;
  renderSubmit?: (control: { busy: boolean; disabled: boolean; label: string; press: () => void }) => JSX.Element;
  footerEnd?: JSX.Element;
  aboveInput?: JSX.Element;
  placeholder?: string;
  renderSuggestion?: (item: Suggestion, active: boolean, choose: () => void) => JSX.Element;
}
function UploadTile(p: { item: UploadItem; editor: ComposerController; disabled?: boolean }) {
  const preview = () => p.item.ref && p.editor.options.files?.onPreview;
  return (
    <View class="flex-row gap-2 items-center bg-secondary rounded-xl px-2 py-1" style={{ width: 226, height: 56 }}>
      {p.item.thumbnail ? (
        <View role={preview() ? "button" : undefined} focusable={!!preview()} testID="chat-preview-draft"
          accessibilityLabel={"预览 " + p.item.name} style={{ cursor: preview() ? "pointer" : "default" }}
          onPress={() => { if (p.item.ref) preview()?.(p.item.ref); }}>
          <Image testID="chat-thumbnail" src={p.item.thumbnail} alt={p.item.name} objectFit="contain" style={{ width: 42, height: 42 }} />
        </View>
      ) : (
        <View class="bg-card rounded-lg items-center justify-center" style={{ width: 42, height: 42 }}>
          <Text variant="caption" color="primary" class="font-semibold">
            {p.item.name.split(".").at(-1)?.slice(0, 5).toUpperCase()}
          </Text>
        </View>
      )}
      <View class="flex-1 gap-1">
        <Text color="default" variant="body" style={{ numberOfLines: 1 }}>
          {p.item.name}
        </Text>
        {p.item.state === "failed" ? (
          <View class="self-start">
            <Button
              label="重试上传"
              testID="chat-upload-retry"
              appearance="subtle"
              size="small"
              disabled={p.disabled}
              onPress={() => p.editor.retry(p.item.key)}
            />
          </View>
        ) : (
          <Text variant="caption" class="text-muted-foreground">
            {p.item.state === "uploading"
              ? "上传中 " + p.item.percent + "%"
              : "已就绪 · " + Math.ceil((p.item.ref?.size ?? 0) / 1024) + " KB"}
          </Text>
        )}
      </View>
      <Button
        label="×"
        accessibilityLabel={"移除 " + p.item.name}
        testID="chat-file-remove"
        size="small"
        appearance="subtle"
        disabled={p.disabled}
        onPress={() => p.editor.remove(p.item.key)}
      />
    </View>
  );
}
export function ComposerEditor(p: EditorProps & { submit: () => void; sendButton: JSX.Element; hint: string }) {
  const menu = signal(false);
  const focused = signal(false);
  const composing = signal(false);
  const wrappedRows = signal(1);
  const range = signal<{ start: number; end: number } | undefined>(undefined);
  const enabled = () =>
    p.controller && !!(p.controller.options.items || p.controller.options.search || p.controller.options.onTrigger);
  const editor = () => p.controller!;
  const open = () => enabled() && !!editor().query();
  let scope: FocusManager | undefined;
  let caret: { start: number; end: number } | undefined;
  let previous: ComposerController | undefined;
  effect(() => {
    const c = p.controller;
    if (c !== previous) {
      previous = c;
      caret = undefined;
      range.set(undefined);
      menu.set(false);
    }
  });
  function query(value: string) {
    if (!enabled() || composing() || p.disabled) return;
    const pos = caret ?? { start: value.length, end: value.length };
    void editor().suggest(value, Math.min(pos.start, value.length), Math.min(pos.end, value.length));
  }
  function change(value: string) {
    menu.set(false);
    range.set(undefined);
    // Some hosts emit the text before the new selection. Infer the edit from the unchanged suffix.
    const old = p.value;
    let tail = 0;
    while (
      tail < Math.min(value.length, old.length) &&
      old[old.length - 1 - tail] === value[value.length - 1 - tail]
    )
      tail++;
    const start = value.length - tail;
    caret = { start, end: start };
    p.onChange(value);
    query(value);
  }
  function insert(value: string, pos: number) {
    caret = { start: pos, end: pos };
    range.set(caret);
    p.onChange(value);
    scope?.focus("composer");
  }
  function choose(item?: Suggestion) {
    if (!open() || p.disabled || composing()) return;
    const result = editor().choose(p.value, item);
    if (result) insert(result.value, result.caret);
  }
  function submit() {
    if (composing()) return;
    if (open() && editor().items().length) {
      choose();
      return;
    }
    if (open() && editor().loading()) return;
    p.submit();
  }
  effect(() => {
    if (!focused() || !open() || composing() || p.disabled) return;
    cleanup(
      keymap.bind(
        { up: () => editor().move(-1), down: () => editor().move(1), escape: () => editor().close() },
        { when: "always", forFocus: true, repeat: true }
      )
    );
  });
  const page = () => Math.floor(editor().index() / 4) * 4;
  function pick(kind: "image" | "file") {
    menu.set(false);
    void editor().pick(kind);
  }
  function trigger(key: string) {
    menu.set(false);
    const prefix = p.value + (!p.value || /\s$/.test(p.value) ? "" : " ") + key;
    insert(prefix, prefix.length);
    query(prefix);
  }
  const header = () =>
    editor().query()?.trigger === "@" ? "引用" : editor().query()?.trigger === "$" ? "Skills" : "命令与 Skills";
  return (
    <View class="bg-card border border-border rounded-2xl shadow-sm gap-2 p-3"
      style={p.composerStyle} focusWithinStyle={p.composerFocusStyle}>
      {p.aboveInput}
      {p.controller?.files().length ? (
        <Scroll direction="horizontal" style={{ height: 58, flexShrink: 0 }} keyboardShouldPersistTaps="always">
          <View class="flex-row gap-2">
            {editor()
              .files()
              .map((file) => (
                <UploadTile item={file} editor={editor()} disabled={p.disabled} />
              ))}
          </View>
        </Scroll>
      ) : null}
      {p.controller?.issue() ? (
        <Text variant="caption" color="danger" accessibilityLiveRegion="polite">
          {editor().issue()}
        </Text>
      ) : null}
      {menu() && p.controller ? (
        <View class="gap-1 border-b border-border pb-2">
          {editor().options.files ? (
            <View class="flex-row items-center gap-1">
              <Button
                testID="chat-pick-file"
                size="small"
                appearance="subtle"
                label="上传文件"
                disabled={editor().full()}
                onPress={() => pick("file")}
              />
              {editor().options.files?.images !== false ? (
                <Button
                  testID="chat-pick-image"
                  size="small"
                  appearance="subtle"
                  label="选择图片"
                  disabled={editor().full()}
                  onPress={() => pick("image")}
                />
              ) : null}
            </View>
          ) : null}
          {enabled() ? (
            <View class="flex-row items-center gap-1">
              <Button
                testID="chat-commands"
                size="small"
                appearance="subtle"
                label="/  命令"
                onPress={() => trigger("/")}
              />
              <Button
                testID="chat-skills"
                size="small"
                appearance="subtle"
                label="$  Skills"
                onPress={() => trigger("$")}
              />
              <Button
                testID="chat-mentions"
                size="small"
                appearance="subtle"
                label="@  引用"
                onPress={() => trigger("@")}
              />
            </View>
          ) : null}
          {editor()
            .options.files?.candidates?.()
            .slice(0, 3)
            .map((ref) => (
              <View class="self-start">
                <Button
                  label={"＋  " + ref.name}
                  size="small"
                  testID="chat-candidate-file"
                  appearance="subtle"
                  disabled={editor().full()}
                  onPress={() => {
                    editor().attach(ref);
                    menu.set(false);
                  }}
                />
              </View>
            ))}
        </View>
      ) : null}
      {open() ? (
        <View class="gap-1 pb-2 border-b border-border">
          <View class="flex-row items-center gap-1">
            <Text variant="caption" class="flex-1 text-muted-foreground">
              {header() + (editor().loading() ? " · 搜索中" : "")}
            </Text>
            {editor().items().length > 4 ? (
              <View class="flex-row items-center">
                <Button
                  size="small"
                  appearance="subtle"
                  label="‹"
                  accessibilityLabel="上一页"
                  onPress={() => editor().move(-1 - (editor().index() % 4))}
                />
                <Text color="default" variant="caption">
                  {page() / 4 + 1 + " / " + Math.ceil(editor().items().length / 4)}
                </Text>
                <Button
                  size="small"
                  appearance="subtle"
                  label="›"
                  accessibilityLabel="下一页"
                  onPress={() =>
                    editor().move(
                      page() + 4 >= editor().items().length ? -editor().index() : 4 - (editor().index() % 4)
                    )
                  }
                />
              </View>
            ) : null}
            <Button
              size="small"
              appearance="subtle"
              label="×"
              accessibilityLabel="关闭候选"
              testID="chat-dismiss"
              onPress={() => editor().close()}
            />
          </View>
          {editor()
            .items()
            .slice(page(), page() + 4)
            .map(
              (s, i) =>
                p.renderSuggestion?.(s, editor().index() === page() + i, () => choose(s)) ?? (
                  <View
                    class={
                      editor().index() === page() + i
                        ? "flex-row items-center gap-2 rounded-lg bg-secondary px-3 py-2"
                        : "flex-row items-center gap-2 px-3 py-2"
                    }
                    role="button"
                    accessibilityLabel={s.label}
                    focusable
                    testID={"chat-option-" + s.id}
                    onPress={() => choose(s)}
                  >
                    <Text variant="body" color="primary" class="font-semibold">
                      {s.kind === "skill" ? "$" : s.kind === "command" ? "/" : "@"}
                    </Text>
                    <Text color="default" variant="body" class="flex-1 font-semibold" style={{ numberOfLines: 1 }}>
                      {s.label}
                    </Text>
                    <Text
                      variant="caption"
                      class="text-muted-foreground"
                      style={{ numberOfLines: 1, maxWidth: "48%" }}
                    >
                      {s.hint ?? s.id}
                    </Text>
                  </View>
                )
            )}
          {editor().failed() ? (
            <Text variant="caption" color="danger">
              候选加载失败
            </Text>
          ) : !editor().items().length && !editor().loading() ? (
            <Text variant="caption" class="text-muted-foreground">
              没有匹配项
            </Text>
          ) : null}
        </View>
      ) : null}
      <View onFocusIn={() => focused.set(true)} onFocusOut={() => focused.set(false)}>
        <FocusScope managerRef={(m) => (scope = m)}>
          <TextArea
            focusId="composer"
            variant="borderless"
            class={p.composerFocusStyle ? "focus-visible:outline-0! focus-visible:border-transparent!" : undefined}
            rows={Math.min(5, Math.max(p.value ? wrappedRows() : 1, p.minRows ?? 2, p.value.split("\n", 5).length))}
            onContentSizeChange={p.minRows === undefined ? undefined : ({ size }) =>
              wrappedRows.set(Math.min(5, Math.max(1, Math.round(size.height / typography.body.lineHeight))))}
            value={p.value}
            onChange={change}
            disabled={p.disabled}
            onSubmit={submit}
            testID="chat-input"
            submitBehavior="submit"
            selectedRange={range()}
            onSelectionChange={(r) => {
              // Layout changes can resend an unchanged selection after dismissal.
              const moved = r.start !== caret?.start || r.end !== caret?.end;
              caret = r;
              range.set(undefined);
              if (moved && focused() && !menu()) query(p.value);
            }}
            onCompositionChange={(e) => {
              composing.set(e.composing);
              if (e.composing) p.controller?.close();
              else query(p.value);
            }}
            pasteMaxSize={p.controller?.maxBytes}
            onPaste={(e) => {
              if (p.controller?.options.files && !p.disabled && (e.files.length || e.tooLarge.length))
                p.controller.add([...e.files, ...e.tooLarge.map(() => null)]);
            }}
            placeholder={p.placeholder ?? p.hint}
            accessibilityLabel={p.placeholder ?? p.hint}
          />
        </FocusScope>
      </View>
      <View class="flex-row items-center gap-1">
        {p.controller?.options.files || enabled() ? (
          <Button
            testID="chat-add"
            size="small"
            appearance="subtle"
            class="rounded-full"
            expanded={menu()}
            accessibilityLabel="添加附件或指令"
            label={menu() ? "×" : "＋"}
            disabled={p.disabled}
            onPress={() => {
              editor().close();
              menu.set(!menu());
            }}
          />
        ) : null}
        <View class="flex-1 flex-row items-center gap-1">
          {p.footerStart}
          {p.actions}
        </View>
        {p.footerEnd}
        {p.sendButton}
      </View>
    </View>
  );
}
