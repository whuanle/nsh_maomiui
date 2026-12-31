import { readFile, writeFile } from "fs/promises";
import { cleanup, keymap, Picker, Scroll, signal, token, View } from "nsh";
import { AlertDialog } from "nsh/base";
import { FileDialog } from "nsh/desktop";
import { Button, FocusScope, Text, TextField, Toggle, typography, useI18n, type FocusManager } from "maomi-ui";
import {
  createEditorDocument, DiffView, Editor, EditorFileError, type EditorFiles, type EditorRef,
} from "maomi-ui-editor";
import {
  addColumnAfter, addRowAfter, createNoteSession, deleteColumn, deleteRow, findNext, findPrev,
  insertNoteImage, insertTable, replaceAll, replaceNext, RichEditor, serializeNote, setLink, setSearchState,
  toggleHeaderRow, toggleList, toggleMark, toggleNode, unsetLink, validNoteLink, type RichCommand, type RichEditorSession,
} from "maomi-ui-editor/rich";
import { TextView } from "maomi-ui-editor/view";

const row = { flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: 7 } as const;
const muted = () => ({ ...typography.body, color: token("muted-foreground") });
const nameOf = (path: string) => path.split(/[\\/]/).pop()!;
const notePath = (path: string) => /\.maomi$/i.test(path);
const markdown = (path: string) => /\.(md|markdown)$/i.test(path);
type Mode = "edit" | "read" | "diff";
type Translate = (zh: string, en: string) => string;

export interface StudioFiles extends EditorFiles {
  open(): Promise<string | null>;
  save(name: string): Promise<string | null>;
}

const desktop: StudioFiles = {
  read: path => readFile(path),
  write: (path, bytes) => writeFile(path, bytes),
  open: () => FileDialog.openFile(),
  save: fileName => FileDialog.saveFile({ fileName, filters: notePath(fileName)
    ? [{ name: "Maomi", extensions: ["maomi"] }] : undefined }),
};

function loadDocument(name: string, source?: { path: string; bytes: Uint8Array }) {
  let session: RichEditorSession | undefined;
  const doc = createEditorDocument(source, notePath(name) ? raw => {
    session = createNoteSession(source ? raw : undefined);
    return serializeNote(session);
  } : undefined);
  const rich = session;
  const changed = signal(false);
  // Keep the hot typing path independent of image size. Flush JSON on review, save or close.
  const flush = () => {
    if (rich) { doc.text.set(serializeNote(rich)); changed.set(false); }
  };
  return { doc, rich, changed, flush, composing: signal(false), writable: false, name: () => nameOf(doc.path() ?? name) };
}
type DocumentState = ReturnType<typeof loadDocument>;

interface ToolbarProps {
  state: DocumentState;
  busy: boolean;
  t: Translate;
  error: (message: string) => void;
  onFind: (find: () => void) => void;
}

function findState(props: ToolbarProps, update?: (query: string, replacement: string) => void) {
  const open = signal(false);
  const query = signal("");
  const replacement = signal("");
  const matches = signal(0);
  function sync() { update?.(open() ? query() : "", replacement()); }
  let scope: FocusManager | undefined;
  function toggle(value: boolean) {
    if (value && open()) { scope?.first(); return; }
    if (!value) scope = undefined;
    open.set(value);
    sync();
  }
  props.onFind(() => toggle(true));
  return {
    open, query, replacement, matches, toggle,
    mount(manager: FocusManager) { scope = manager; },
    changeQuery(value: string) { query.set(value); sync(); },
    changeReplacement(value: string) { replacement.set(value); sync(); },
  };
}

function FindBar(props: {
  find: ReturnType<typeof findState>; t: Translate; busy: boolean;
  next: () => void; previous: () => void; replace: () => void; replaceAll: () => void;
}) {
  const { find, t } = props;
  return (
    <View style={row}>
      <View style={{ minWidth: 112, flex: 1 }}>
        <FocusScope managerRef={find.mount}>
          <TextField value={find.query()} onChange={find.changeQuery} testID="studio-query" autoFocus selectTextOnFocus
            accessibilityLabel={t("查找", "Find")} placeholder={t("查找", "Find")} onSubmit={props.next} />
        </FocusScope>
      </View>
      <Text testID="studio-matches" style={muted()}>{t("匹配 ", "Matches ") + find.matches()}</Text>
      <Button testID="studio-previous" label={t("上一处", "Previous")} appearance="secondary"
        disabled={props.busy || !find.matches()} onPress={props.previous} />
      <Button testID="studio-next" label={t("下一处", "Next")} appearance="secondary"
        disabled={props.busy || !find.matches()} onPress={props.next} />
      <View style={{ minWidth: 112, flex: 1 }}>
        <TextField value={find.replacement()} onChange={find.changeReplacement} testID="studio-replacement"
          accessibilityLabel={t("替换为", "Replace with")} placeholder={t("替换为", "Replace with")} />
      </View>
      <Button testID="studio-replace" label={t("替换", "Replace")} appearance="secondary"
        disabled={props.busy || !find.matches()} onPress={props.replace} />
      <Button testID="studio-replace-all" label={t("全部替换", "Replace all")}
        disabled={props.busy || !find.matches()} onPress={props.replaceAll} />
    </View>
  );
}

function Note(props: ToolbarProps) {
  const { t, state } = props;
  const editor = state.rich!;
  const revision = signal(0);
  const url = signal("");
  const linking = signal(false);
  cleanup(editor.on("revision", () => revision.set(editor.revision)));
  const find = findState(props, (search, replace) => {
    editor.run(setSearchState({ search, replace, literal: true }));
    find.matches.set(search ? editor.getMatchHighlights().length : 0);
  });
  cleanup(editor.on("update", () => {
    state.changed.set(true);
    if (find.open() && find.query()) find.matches.set(editor.getMatchHighlights().length);
  }));
  function active(name: string) {
    revision();
    return editor.isActive(name);
  }
  function run(command: RichCommand) {
    if (props.busy || editor.composing) return;
    const success = editor.run(command);
    props.error(success ? "" : t("当前选区不支持此操作", "Not available for this selection"));
    editor.focus();
    return success;
  }
  function link() {
    const href = url().trim();
    if (!validNoteLink(href)) {
      props.error(t("请输入 http 或 https 链接", "Enter an http or https link"));
      return;
    }
    if (run(setLink({ href }))) linking.set(false);
  }
  const imageError = () => t("请使用 2 MiB 以内的 PNG、JPEG、GIF 或 WebP", "Choose PNG, JPEG, GIF or WebP up to 2 MiB");
  let disposed = false;
  const picking = signal(false);
  cleanup(() => { disposed = true; });
  async function image() {
    if (picking()) return;
    picking.set(true);
    try {
      const [picked] = await Picker.pickImages({ maxDimension: 1200 });
      if (!picked || disposed) return;
      const data = await picked.file.bytes();
      if (disposed || props.busy) return;
      const inserted = insertNoteImage(editor, { data, mime: picked.file.type, name: picked.file.name, ...picked.size });
      props.error(inserted ? "" : imageError());
      editor.focus();
    } catch {
      if (!disposed) props.error(t("无法读取图片，请检查文件及选取权限", "Check the image file and picker permissions"));
    } finally { if (!disposed) picking.set(false); }
  }
  return (
    <View style={{ flex: 1, gap: 10 }}>
      <View style={row}>
        <Toggle label={t("标题", "Heading")} testID="studio-heading" pressed={active("heading")} disabled={props.busy}
          onPressedChange={() => run(toggleNode("heading", "paragraph", { level: 2 }))} />
        <Toggle label={t("粗体", "Bold")} testID="studio-bold" pressed={active("bold")} disabled={props.busy}
          onPressedChange={() => run(toggleMark("bold"))} />
        <Toggle label={t("列表", "List")} testID="studio-list" pressed={active("bulletList")} disabled={props.busy}
          onPressedChange={() => run(toggleList("bulletList", "listItem"))} />
        <Toggle label={t("链接", "Link")} testID="studio-link" pressed={linking() || active("link")} disabled={props.busy}
          onPressedChange={() => {
            if (active("link")) run(unsetLink());
            else { url.set(""); linking.set(!linking()); }
          }} />
        <Button label={t("图片", "Image")} testID="studio-image" appearance="secondary"
          disabled={props.busy || picking()} onPress={image} />
        <Button label={t("表格", "Table")} testID="studio-table" appearance="secondary" disabled={props.busy}
          onPress={() => run(insertTable({ rows: 3, cols: 3 }))} />
        <Button label={t("撤销", "Undo")} testID="studio-undo" appearance="secondary"
          disabled={props.busy || (revision(), editor.undoDepth === 0)} onPress={() => run({ command: "undo" })} />
        <Button label={t("重做", "Redo")} testID="studio-redo" appearance="secondary"
          disabled={props.busy || (revision(), editor.redoDepth === 0)} onPress={() => run({ command: "redo" })} />
        <Toggle label={t("查找替换", "Find & replace")} testID="studio-find" pressed={find.open()}
          disabled={props.busy || state.composing()} onPressedChange={value => { find.toggle(value); if (!value) editor.focus(); }} />
      </View>
      <If when={active("table")}>
        <View style={row}>
          <Button label={t("插入行", "Add row")} testID="studio-add-row" appearance="secondary" size="small"
            disabled={props.busy} onPress={() => run(addRowAfter())} />
          <Button label={t("插入列", "Add column")} testID="studio-add-column" appearance="secondary" size="small"
            disabled={props.busy} onPress={() => run(addColumnAfter())} />
          <Button label={t("切换表头", "Toggle header")} testID="studio-header" appearance="secondary" size="small"
            disabled={props.busy} onPress={() => run(toggleHeaderRow())} />
          <Button label={t("删除行", "Delete row")} testID="studio-delete-row" appearance="secondary" size="small"
            disabled={props.busy} onPress={() => run(deleteRow())} />
          <Button label={t("删除列", "Delete column")} testID="studio-delete-column" appearance="secondary" size="small"
            disabled={props.busy} onPress={() => run(deleteColumn())} />
        </View>
      </If>
      <If when={find.open()}>
        <FindBar t={t} find={find} busy={props.busy} previous={() => run(findPrev())} next={() => run(findNext())}
          replace={() => run(replaceNext())} replaceAll={() => run(replaceAll())} />
      </If>
      <If when={linking()}>
        <View style={row}>
          <View style={{ flex: 1, minWidth: 160 }}>
            <TextField testID="studio-url" accessibilityLabel={t("链接地址", "Link URL")} value={url()} autoFocus
              placeholder="https://" onChange={url.set} onSubmit={link} />
          </View>
          <Button testID="studio-apply" label={t("应用链接", "Apply link")} onPress={link} />
        </View>
      </If>
      <RichEditor testID="studio-note" editor={editor} editable={!props.busy}
        accessibilityLabel={t("图文正文", "Note content")} placeholder={t("写下第一段内容…", "Start writing…")}
        onCompositionChange={({ composing }) => state.composing.set(composing)}
        pasteMaxSize={2 * 1024 * 1024}
        onPasteFiles={({ paste }) => {
          if (props.busy) return;
          for (const file of paste.files) if (!insertNoteImage(editor, file)) props.error(imageError());
          if (paste.tooLarge.length) props.error(imageError());
        }}
        styles={{
          content: { padding: 22, fontSize: 16, lineHeight: 26, color: token("foreground") },
          nodes: { heading: { fontSize: 24, lineHeight: 34, fontWeight: "700" } },
          caret: { backgroundColor: token("primary") }, placeholder: { color: token("muted-foreground") },
          marks: { bold: { fontWeight: "700" }, link: { color: token("primary"), textDecorationLine: "underline" } },
        }} style={{ flex: 1, backgroundColor: token("card"), borderRadius: 8, borderWidth: 1, borderColor: token("border") }} />
    </View>
  );
}

function Source(props: ToolbarProps) {
  const { t, state } = props;
  const find = findState(props);
  const position = signal("1 : 1");
  const wrap = signal(markdown(state.name()));
  let editor: EditorRef;
  function step(command: "findNext" | "findPrevious") { editor.run(command); editor.focus(); }
  return (
    <View style={{ flex: 1, gap: 10 }}>
      <View style={row}>
        <Toggle label={t("查找替换", "Find & replace")} testID="studio-find" pressed={find.open()}
          disabled={props.busy || state.composing()} onPressedChange={value => { find.toggle(value); if (!value) editor.focus(); }} />
        <Toggle label={t("自动换行", "Wrap")} testID="studio-wrap" pressed={wrap()} onPressedChange={wrap.set} />
        <Button label={t("撤销", "Undo")} testID="studio-undo" appearance="secondary" disabled={props.busy}
          onPress={() => { editor.run("undo"); editor.focus(); }} />
        <Button label={t("重做", "Redo")} testID="studio-redo" appearance="secondary" disabled={props.busy}
          onPress={() => { editor.run("redo"); editor.focus(); }} />
        <Text style={muted()}>{t("行列  ", "Ln, Col  ") + position()}</Text>
      </View>
      <If when={find.open()}>
        <FindBar t={t} find={find} busy={props.busy}
          previous={() => step("findPrevious")} next={() => step("findNext")}
          replace={() => { editor.replace(find.replacement()); editor.focus(); }}
          replaceAll={() => {
            void editor.replaceAll(find.replacement()).catch(() => props.error(t("替换失败", "Replace failed")));
            editor.focus();
          }} />
      </If>
      <Editor testID="studio-code" ref={ref => { editor = ref; }} variant="outlined" value={state.doc.text()}
        onChange={state.doc.text.set} language={state.name()} style={{ flex: 1 }} fontSize={15} lineHeight={23}
        readOnly={props.busy} accessibilityLabel={t("源码", "Source code")} softWrap={wrap()} indentGuides
        onCompositionChange={({ composing }) => state.composing.set(composing)}
        onFindWithSelection={({ query }) => { find.changeQuery(query); find.toggle(true); }}
        search={find.open() ? { query: find.query() } : null} onSearchChange={({ result }) => find.matches.set(result.count)}
        onSelectionChange={selections => {
          const p = selections.at(-1)?.head;
          if (p) position.set((p.line + 1) + " : " + (p.column + 1));
        }} />
    </View>
  );
}

export interface EditorStudioProps {
  files?: StudioFiles;
  /** An embedding tab/router can ask the editor before leaving. */
  onGuard?: (guard: () => Promise<boolean>) => void;
}

export function EditorStudio(props: EditorStudioProps = {}) {
  const i18n = useI18n();
  const t: Translate = (zh, en) => i18n.locale().startsWith("zh") ? zh : en;
  const files = props.files ?? desktop;
  const current = signal<DocumentState | null>(loadDocument("Untitled.ts"));
  const mode = signal<Mode>("edit");
  const feedback = signal("");
  const error = signal("");
  const busy = signal(false);
  // Marked IME text is external to the document until the input method commits.
  const blocked = () => busy() || !!current()?.composing();
  const diff = signal("");
  const dirty = () => current()?.changed() || current()?.doc.dirty();
  let mounted = true;
  let find: (() => void) | undefined;
  cleanup(() => { mounted = false; });

  function explain(e: unknown) {
    if (e instanceof EditorFileError) {
      switch (e.reason) {
        case "conflict": return t("磁盘版本已更改，请另存为副本", "File changed on disk. Save as a copy.");
        case "encoding": return t("仅支持 UTF-8 文本", "Only UTF-8 text is supported");
        case "mixedEndings": return t("请先统一换行符为 LF 或 CRLF", "Use consistent LF or CRLF line breaks");
        case "tooLarge": return t("文件超出 8 MiB，请缩小图片或拆分文档", "Over 8 MiB. Resize images or split the document.");
        case "verification": return t("写后核对失败，请另存副本", "Verification failed. Save as a copy.");
      }
    }
    const code = (e as { code?: string })?.code;
    return t("操作失败，草稿已保留。检查文件格式和权限，或另存为副本。", "Draft kept. Check format and permissions or save a copy.")
      + (code ? " (" + code + ")" : "");
  }

  async function perform(action: () => Promise<boolean>) {
    if (blocked() || !mounted) return false;
    busy.set(true);
    error.set("");
    feedback.set("");
    try { return await action(); }
    catch (e) { if (mounted) error.set(explain(e)); return false; }
    finally { if (mounted) busy.set(false); }
  }

  async function save(copy = false) {
    const state = current();
    if (!state) return false;
    // An Open dialog grants read access only. The first save requests write access.
    const target = copy || !state.writable ? await files.save(state.name()) : state.doc.path();
    if (!target || !mounted) return false;
    if (notePath(target) !== !!state.rich) {
      error.set(t("仅图文笔记使用 .maomi 后缀", "Use .maomi only for rich notes"));
      return false;
    }
    state.flush();
    const clean = await state.doc.save(files, target);
    if (!mounted) return false;
    state.writable = true;
    state.flush();
    if (!clean || dirty()) return false;
    feedback.set(t("已保存并核对", "Saved and verified"));
    if (mode() === "diff") mode.set("edit");
    return true;
  }

  async function confirmClose() {
    // A pasted, unsupported link may fail validation. Still allow closing without saving.
    try {
      current()?.flush();
      if (!dirty()) return true;
    } catch { /* Save reports the validation failure. Discard must remain available. */ }
    const { action } = await AlertDialog.show({
      title: t("保存更改？", "Save changes?"), description: current()!.name(), closeOnEscape: true,
      actions: [
        { id: "cancel", label: t("取消", "Cancel"), role: "cancel" },
        { id: "discard", label: t("放弃", "Discard"), role: "destructive" },
        { id: "save", label: t("保存", "Save"), role: "default" },
      ],
    });
    return mounted && (action === "discard" || (action === "save" && await save()));
  }
  props.onGuard?.(() => perform(confirmClose));

  const replace = (choice: "open" | "close" | "ts" | "md" | "maomi") => perform(async () => {
    if (!await confirmClose() || !mounted) return false;
    let next: DocumentState | null = null;
    if (choice === "open") {
      const path = await files.open();
      if (!path || !mounted) return false;
      const bytes = await files.read(path);
      if (!mounted) return false;
      next = loadDocument(path, { path, bytes });
      feedback.set((bytes.length / 1024).toFixed(1) + " KiB");
    } else if (choice !== "close") next = loadDocument("Untitled." + choice);
    find = undefined;
    mode.set("edit");
    current.set(next);
    return true;
  });
  cleanup(keymap.bind({
    "mod+s": () => void perform(save),
    "mod+shift+s": () => void perform(() => save(true)),
    "mod+o": () => void replace("open"),
    "mod+f": () => { if (mode() === "edit" && !blocked()) find?.(); },
  }));

  function switchTo(next: Mode) {
    if (blocked()) return;
    try { current()?.flush(); mode.set(next); diff.set(""); }
    catch (e) { error.set(explain(e)); }
  }
  return (
    <View style={{ gap: 12, flex: 1, minHeight: 460, padding: 16, backgroundColor: token("background") }} testID="editor-studio">
      <View style={row}>
        <Button testID="studio-open" label={t("打开文件", "Open file")} disabled={blocked()} onPress={() => replace("open")} />
        <Button testID="studio-new" label={t("新建代码", "New code")} disabled={blocked()} onPress={() => replace("ts")} appearance="secondary" />
        <Button testID="studio-markdown" label="Markdown" disabled={blocked()} onPress={() => replace("md")} appearance="secondary" />
        <Button testID="studio-rich" label={t("新建图文", "New note")} disabled={blocked()} onPress={() => replace("maomi")} appearance="secondary" />
        <View style={{ flex: 1 }} />
        <Button testID="studio-save" label={t("保存", "Save")} disabled={blocked() || !current()} onPress={() => perform(save)} />
        <Button testID="studio-save-as" label={t("另存为", "Save as")} disabled={blocked() || !current()}
          onPress={() => perform(() => save(true))} appearance="secondary" />
        <Button testID="studio-close" label={t("关闭", "Close")} disabled={blocked() || !current()}
          onPress={() => replace("close")} appearance="secondary" />
      </View>
      <Each of={current() ? [current()!] : []}>{item => {
        const state = item();
        const { doc, rich } = state;
        let previewY = 0;
        cleanup(() => rich?.dispose());
        return (
          <View style={{ flex: 1, gap: 12 }}>
            <View style={row}>
              <Text style={{ ...typography.subtitle, color: token("foreground"), flex: 1, minWidth: 100, numberOfLines: 1 }}>
                {state.name() + (dirty() ? t("  •  未保存", "  •  Unsaved") : "")}
              </Text>
              <Button testID="studio-edit" label={t("编辑", "Edit")} size="small" disabled={blocked()} selected={mode() === "edit"}
                variant={mode() === "edit" ? "solid" : "filled"} onPress={() => switchTo("edit")} />
              <If when={markdown(state.name())}>
                <Button testID="studio-read" label={t("阅读", "Read")} size="small" disabled={blocked()} selected={mode() === "read"}
                  variant={mode() === "read" ? "solid" : "filled"} onPress={() => switchTo("read")} />
              </If>
              <Button testID="studio-diff" label={t("审阅", "Review")} size="small" disabled={blocked()} selected={mode() === "diff"}
                variant={mode() === "diff" ? "solid" : "filled"} onPress={() => switchTo("diff")} />
            </View>
            <View style={{ flex: 1, display: mode() === "edit" ? "flex" : "none" }}>
              {rich ? <Note state={state} busy={busy()} t={t} error={error.set} onFind={action => { find = action; }} /> :
                <Source state={state} busy={busy()} t={t} error={error.set} onFind={action => { find = action; }} />}
            </View>
            <If when={mode() === "read"}>
              <Scroll testID="studio-scroll" contentOffset={{ y: previewY }} onScroll={({ offset }) => { previewY = offset.y; }}
                style={{ flex: 1, backgroundColor: token("card") }} contentStyle={{ padding: 20 }}>
                <TextView testID="studio-preview" markdown={doc.text()} onLinkPress={({ url }) => feedback.set(url)} />
              </Scroll>
            </If>
            <If when={mode() === "diff"}>
              <DiffView testID="studio-review" before={doc.before()} after={doc.text()} accessibilityLabel={t("与保存版本对比", "Changes since save")}
                onStatsChange={({ added, deleted }) => diff.set("+" + added + "  −" + deleted)} style={{ flex: 1 }} />
            </If>
            <Text style={{ ...muted(), numberOfLines: 1, textOverflow: "ellipsis-middle" }}>
              {"UTF-8" + (doc.bom ? " BOM" : "") + "   ·   " + doc.lineEnding + "   ·   "
                + (state.composing() ? t("正在选字", "Composing") : mode() === "diff" ? diff() : keymap.label("mod+s") + "  " + t("保存", "Save"))
                + (doc.path() ? "   ·   " + doc.path() : "")}
            </Text>
          </View>
        );
      }}</Each>
      <If when={!current()}>
        <Text style={muted()}>{t("打开本地文件，或从上方新建文档。", "Open a local file or create a document above.")}</Text>
      </If>
      <If when={error() || (feedback() && !dirty())}>
        <Text testID="studio-message" accessibilityLiveRegion="polite"
          style={{ ...typography.body, numberOfLines: 2, color: token(error() ? "destructive" : "muted-foreground") }}>{error() || feedback()}</Text>
      </If>
    </View>
  );
}
