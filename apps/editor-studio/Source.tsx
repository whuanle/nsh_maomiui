import * as css from "./Source.css.ts";
import { signal, View } from "nsh";
import { Text } from "maomi-ui";
import { Editor, useEditorToolbar } from "maomi-ui-editor";
import { readable } from "./Documents";
import { FindBar, findState, type ToolbarProps } from "./FindBar";
import { StudioToolbar, timeStamp, Tool } from "./Tools";

export function Source(props: ToolbarProps) {
  const { t, state } = props;
  const find = findState(props);
  const { position } = state;
  const wrap = signal(readable(state.name()));
  const numbers = signal(true);
  const whitespace = signal(false);
  const disabled = () => props.busy || state.composing();
  const tools = useEditorToolbar({ disabled, onError: () => props.error(t("操作失败", "Command failed")) });
  const editor = () => tools.editor()!;
  state.focus = () => tools.editor()?.focus();
  function step(command: "findNext" | "findPrevious") { editor().run(command); editor().focus(); }
  const lineNumbers = tools.command({ id: "numbers", label: () => t("显示行号", "Line numbers"),
    checked: numbers, execute: () => numbers.set(!numbers()) });
  const spaces = tools.command({ id: "whitespace", label: () => t("显示空格", "Whitespace"),
    checked: whitespace, execute: () => whitespace.set(!whitespace()) });
  const softWrap = tools.command({ id: "wrap", label: () => t("自动换行", "Wrap"),
    checked: wrap, execute: () => wrap.set(!wrap()) });
  const time = tools.command({ id: "time", label: () => t("插入时间", "Insert time"),
    execute: view => view.insert(timeStamp()) });
  return (
    <View style={css.content}>
      <StudioToolbar label={t("代码工具栏", "Code tools")} layout={props.toolbar} disabled={disabled()}
        items={[tools.undo, tools.redo, "separator", tools.indent, tools.outdent, lineNumbers, spaces, softWrap]}
        extra={[time, tools.toggleComment, tools.duplicateLinesDown]} end={<>
          <If when={!props.full}><Text style={css.muted()}>{t("行列  ", "Ln, Col  ") + position()}</Text></If>
          <Tool icon="find" label={t("查找替换", "Find & replace")} text pressed={find.open()} disabled={disabled()}
            action={() => { find.toggle(!find.open()); if (!find.open()) editor().focus(); }} />
        </>} />
      <If when={find.open()}>
        <FindBar t={t} find={find} busy={props.busy}
          previous={() => step("findPrevious")} next={() => step("findNext")}
          replace={() => { editor().replace(find.replacement()); editor().focus(); }}
          replaceAll={() => {
            void editor().replaceAll(find.replacement()).catch(() => props.error(t("替换失败", "Replace failed")));
            editor().focus();
          }} />
      </If>
      <Editor testID="studio-code" autoFocus={props.full && !state.sample()} ref={tools.ref} variant="outlined" value={state.doc.text()}
        onChange={state.doc.text.set} language={state.name()} style={css.fill} fontSize={props.fontSize ?? 15} lineHeight={(props.fontSize ?? 15) + 9}
        lineNumbers={numbers()} showWhitespaces={whitespace()} highlighting folding
        styles={{ selection: css.selection, content: css.codeContent,
          caret: css.cursor() }}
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
