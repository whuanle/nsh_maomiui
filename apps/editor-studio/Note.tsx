import * as css from "./Note.css.ts";
import { cleanup, computed, Picker, signal, View } from "nsh";
import { Button, Image, TextField } from "maomi-ui";
import { EditorToolbar } from "maomi-ui-editor";
import {
  findNext, findPrev, insertNoteImage, replaceAll, replaceNext, RichEditor, setLink, setSearchState,
  useRichEditorToolbar, unsetLink, validNoteLink, type RichCommand, type RichNodeViewProps,
} from "maomi-ui-editor/rich";
import { FindBar, findState, row, type ToolbarProps } from "./FindBar";
import { StudioToolbar, timeStamp, Tool } from "./Tools";

export function NoteImage(props: { view: RichNodeViewProps; maxWidth: number }) {
  const attrs = computed(() => props.view.node.attrs);
  const width = () => Number(attrs().width) || 380;
  const size = () => Math.min(width(), props.maxWidth);
  return <Image testID="studio-embedded-image" src={attrs().src} alt={attrs().alt ?? ""} fadeDuration={0}
    objectFit="contain" style={{ width: size(), height: size() * ((Number(attrs().height) || 220) / width()) }} />;
}

export function Note(props: ToolbarProps) {
  const { t, state } = props;
  const editor = state.rich!;
  const width = signal(0);
  const margin = () => props.full ? Math.max(20, (width() - 660) / 2) : 22;
  state.focus = () => editor.focus();
  const disabled = () => props.busy || state.composing();
  const tools = useRichEditorToolbar(editor, { disabled, onError: () => props.error(t("操作失败", "Command failed")) });
  const url = signal("");
  const linking = signal(false);
  const find = findState(props, (search, replace) => {
    editor.run(setSearchState({ search, replace, literal: true }));
    find.matches.set(search ? editor.getMatchHighlights().length : 0);
  });
  let redoDepth = editor.redoDepth;
  cleanup(editor.on("update", () => {
    state.changed.set(true);
    // History depth only signals when to compare. A new edit after undo can
    // reach the same depth as the saved draft with entirely different text.
    if (redoDepth !== editor.redoDepth) {
      redoDepth = editor.redoDepth;
      try { state.flush(); }
      catch { /* Keep an invalid draft dirty. Save and review report the error. */ }
    }
    if (find.open() && find.query()) find.matches.set(editor.getMatchHighlights().length);
  }));
  function run(command: RichCommand) {
    if (disabled() || editor.composing) return;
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
  cleanup(() => { disposed = true; });
  async function image() {
    try {
      const [picked] = await Picker.pickImages({ maxDimension: 1200 });
      if (!picked || disposed) return;
      const data = await picked.file.bytes();
      if (disposed || disabled() || editor.composing) return;
      const inserted = insertNoteImage(editor, { data, mime: picked.file.type, name: picked.file.name, ...picked.size });
      props.error(inserted ? "" : imageError());
      editor.focus();
    } catch {
      if (!disposed) props.error(t("无法读取图片，请检查文件及选取权限", "Check the image file and picker permissions"));
    }
  }
  const linkTool = tools.command({
    id: "link", label: () => t("链接", "Link"), checked: () => linking() || tools.active("link"), focus: false,
    execute: () => {
      if (tools.active("link")) run(unsetLink());
      else { url.set(""); linking.set(!linking()); }
    },
  });
  const photo = tools.command({ id: "image", label: () => t("图片", "Image"), execute: image });
  const time = tools.command({ id: "time", label: () => t("插入时间", "Insert time"),
    execute: session => session.insertContent(timeStamp()) });
  return (
    <View style={css.content}>
      <StudioToolbar label={t("图文工具栏", "Formatting")} layout={props.toolbar} disabled={disabled()}
        items={[tools.undo, tools.redo, "separator", tools.heading, tools.bold, tools.italic, tools.strike,
          "separator", tools.list, tools.numbered, linkTool, photo, tools.table]}
        extra={[time, tools.code]} end={
          <Tool icon="find" label={t("查找替换", "Find & replace")} text pressed={find.open()} disabled={disabled()}
            action={() => { find.toggle(!find.open()); if (!find.open()) editor.focus(); }} />
        } />
      <If when={tools.active("table")}>
        <EditorToolbar testID="studio" accessibilityLabel={t("表格工具栏", "Table tools")}
          items={[tools.addRow, tools.addColumn, tools.toggleHeader, tools.deleteRow, tools.deleteColumn]} />
      </If>
      <If when={find.open()}>
        <FindBar t={t} find={find} busy={props.busy} previous={() => run(findPrev())} next={() => run(findNext())}
          replace={() => run(replaceNext())} replaceAll={() => run(replaceAll())} />
      </If>
      <If when={linking()}>
        <View style={row}>
          <View style={css.linkField}>
            <TextField testID="studio-url" accessibilityLabel={t("链接地址", "Link URL")} value={url()} autoFocus
              placeholder="https://" onChange={url.set} onSubmit={link} />
          </View>
          <Button label={t("取消", "Cancel")} appearance="subtle" onPress={() => { linking.set(false); editor.focus(); }} />
          <Button testID="studio-apply" label={t("应用链接", "Apply link")} onPress={link} />
        </View>
      </If>
      <RichEditor testID="studio-note" autoFocus={props.full && !state.sample()} editor={editor} editable={!props.busy}
        onLayout={({ bounds }) => {
          if (!bounds.size.width) return;
          width.set(bounds.size.width);
          state.imageWidth.set(Math.max(1, width() - 2 * margin() - 4));
        }}
        accessibilityLabel={t("图文正文", "Note content")} placeholder={t("写下第一段内容…", "Start writing…")}
        onCompositionChange={({ composing }) => state.composing.set(composing)}
        pasteMaxSize={2 * 1024 * 1024}
        onPasteFiles={({ paste }) => {
          if (props.busy) return;
          for (const file of paste.files) if (!insertNoteImage(editor, file)) props.error(imageError());
          if (paste.tooLarge.length) props.error(imageError());
        }}
        styles={{
          content: { ...css.foreground(), paddingVertical: props.full ? 26 : 22, paddingHorizontal: margin(),
            fontSize: props.fontSize ?? 16, lineHeight: (props.fontSize ?? 16) + 11 },
          nodes: {
            heading: { ...css.heading, fontSize: (props.fontSize ?? 16) + (props.full ? 11 : 8) },
            paragraph: css.paragraph,
          },
          selection: css.selection,
          caret: css.cursor(), placeholder: css.muted(),
          marks: { bold: css.bold, italic: css.italic, link: css.link() },
        }} style={css.note()} />
    </View>
  );
}
