import * as css from "./editor-studio.css.ts";
import { cleanup, keymap, Scroll, signal, token, View } from "nsh";
import { Button, Text } from "maomi-ui";
import { DiffView } from "maomi-ui-editor";
import { TextView } from "maomi-ui-editor/view";
import { markdown, useDocuments, type StudioFiles } from "../apps/editor-studio/Documents";
import { Note as RichEditorPage } from "../apps/editor-studio/Note";
import { Source } from "../apps/editor-studio/Source";

export type { StudioFiles };

export interface EditorStudioProps {
  files?: StudioFiles;
  /** An embedding tab/router can ask the editor before leaving. */
  onGuard?: (guard: () => Promise<boolean>) => void;
}

// The Gallery has room for a single document. The full window lives in apps/editor-studio.
export function EditorStudio(props: EditorStudioProps = {}) {
  const { current, busy, blocked, feedback, error, create, open, write, close, switchTo, t } = useDocuments(props);
  const row = css.row;
  const muted = () => css.muted();
  return (
    <View style={css.studio()} testID="editor-studio">
      <View style={row}>
        <Button testID="studio-open" label={t("打开文件", "Open file")} disabled={blocked()} onPress={open} />
        <Button testID="studio-new" label={t("新建代码", "New code")} disabled={blocked()} onPress={() => create("ts")} appearance="secondary" />
        <Button testID="studio-markdown" label="Markdown" disabled={blocked()} onPress={() => create("md")} appearance="secondary" />
        <Button testID="studio-rich" label={t("新建图文", "New note")} disabled={blocked()} onPress={() => create("maomi")} appearance="secondary" />
        <View style={css.fill} />
        <Button testID="studio-save" label={t("保存", "Save")} disabled={blocked() || !current()} onPress={() => write()} />
        <Button testID="studio-save-as" label={t("另存为", "Save as")} disabled={blocked() || !current()}
          onPress={() => write(true)} appearance="secondary" />
        <Button testID="studio-close" label={t("关闭", "Close")} disabled={blocked() || !current()} onPress={close} appearance="secondary" />
      </View>
      <Each of={current() ? [current()!] : []}>{item => {
        const state = item();
        const { doc, rich, mode } = state;
        const diff = signal("");
        cleanup(() => rich?.dispose());
        return (
          <View style={css.content}>
            <View style={row}>
              <Text style={css.subtitle()}>
                {state.name() + (state.dirty() ? t("  •  未保存", "  •  Unsaved") : "")}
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
            <View style={{ ...css.fill, display: mode() === "edit" ? "flex" : "none" }}>
              {rich ? <RichEditorPage state={state} busy={busy()} t={t} error={error.set} /> :
                <Source state={state} busy={busy()} t={t} error={error.set} />}
            </View>
            <If when={mode() === "read"}>
              <Scroll testID="studio-scroll" contentOffset={{ y: state.previewY }} onScroll={({ offset }) => { state.previewY = offset.y; }}
                style={css.scroll()} contentStyle={css.scrollContent}>
                <TextView testID="studio-preview" markdown={doc.text()} onLinkPress={({ url }) => feedback.set(url)} />
              </Scroll>
            </If>
            <If when={mode() === "diff"}>
              <DiffView testID="studio-review" before={doc.before()} after={doc.text()} accessibilityLabel={t("与保存版本对比", "Changes since save")}
                onStatsChange={({ added, deleted }) => diff.set("+" + added + "  −" + deleted)} style={css.fill} />
            </If>
            <Text style={{ ...muted(), ...css.status }}>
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
      <If when={error() || (feedback() && !current()?.dirty())}>
        <Text testID="studio-message" accessibilityLiveRegion="polite"
          style={{ ...css.message, color: token(error() ? "destructive" : "muted-foreground") }}>{error() || feedback()}</Text>
      </If>
    </View>
  );
}
