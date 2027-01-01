import { cleanup, effect, keymap, signal, Text, token, untracked, View } from "nsh";
import { Button, Menu, Sheet, useLayoutWidth, type StateStorage } from "maomi-ui";
import { useDocuments, readable, type DocumentState, type Documents, type Mode, type StudioOptions } from "./Documents";
import { Note } from "./Note";
import { Source } from "./Source";
import { Reader, Guide } from "./Reader";
import { Review } from "./Review";
import { Reference } from "./Reference";
import { samples } from "./Samples";
import { Sidebar } from "./Sidebar";
import { ToolbarSettings, useToolbarSettings } from "./ToolbarSettings";
import { Divider, SymbolIcon, Tool, type ToolbarLayout } from "./Tools";

const row = { flexDirection: "row", alignItems: "center" } as const;
const caption = () => ({ fontSize: 12, color: token("muted-foreground"), numberOfLines: 1 });

function Modes(props: { model: Documents; wide: boolean }) {
  const { current, blocked, switchTo } = props.model;
  const mode = (id: Mode, label: string) =>
    <Button testID={"studio-" + id} size="small" label={label} disabled={blocked()} selected={current()?.mode() === id}
      appearance={current()?.mode() === id ? "secondary" : "subtle"} onPress={() => switchTo(id)} />;
  return <View style={{ ...row, backgroundColor: token("secondary"), borderRadius: 8, padding: 3 }}>
    {mode("edit", readable(current()?.name() ?? "") ? "源码" : "编辑")}
    <If when={readable(current()?.name() ?? "")}>
      <If when={props.wide}>{mode("split", "分栏")}</If>
      {mode("read", "阅读")}
    </If>
    {mode("diff", "审阅")}
  </View>;
}

function Page(props: { state: DocumentState; model: Documents; fontSize: number; showing: boolean; toolbar: ToolbarLayout }) {
  const { state, model } = props;
  const { mode, rich } = state;
  cleanup(() => rich?.dispose());
  // Hidden pages stay mounted to preserve their selection and undo history.
  // Only a return to the page should restore focus, never an edit or a Find command.
  let visible = props.showing;
  effect(() => {
    const returning = !visible && props.showing;
    visible = props.showing;
    if (returning) untracked(() => {
      if (mode() === "edit" || mode() === "split") state.focus?.();
    });
  });
  return <View testID={props.showing ? "editor-active" : undefined}
    style={{ flex: 1, minWidth: 0, flexDirection: "row", gap: 14, display: props.showing ? "flex" : "none" }}>
    <View style={{ flex: 1, minWidth: 0, display: mode() === "edit" || mode() === "split" ? "flex" : "none" }}>
      {rich
        ? <Note state={state} toolbar={props.toolbar} busy={model.busy()} t={model.t} error={model.error.set} fontSize={props.fontSize + 1} full />
        : <Source state={state} toolbar={props.toolbar} busy={model.busy()} t={model.t} error={model.error.set} fontSize={props.fontSize} full />}
    </View>
    <If when={mode() === "read" || mode() === "split"}>
      <Reader state={state} fontSize={props.fontSize} split={mode() === "split"} onLink={model.feedback.set} />
    </If>
    <If when={mode() === "diff"}>
      <Review state={state} fontSize={props.fontSize} />
    </If>
  </View>;
}

export function Workspace(props: StudioOptions & { toolbarStorage?: StateStorage } = {}) {
  const toolbars = useToolbarSettings(props.toolbarStorage);
  const model = useDocuments({
    files: props.files, multiple: true, initial: props.initial ?? samples[0],
    onGuard: check => props.onGuard?.(async () => await toolbars.beforeExit() && check()),
  });
  const { current, reference, blocked, error, feedback } = model;
  const { guide } = model;
  const menu = signal(false);
  const rail = signal(true);
  const drawer = signal(false);
  const layout = useLayoutWidth();
  const narrow = () => layout.width() < 900;
  const sidebar = () => !narrow() && rail();
  const available = () => layout.width() - (sidebar() ? 224 : 0);
  const canSplit = () => available() >= 790;
  const compact = () => available() < 740;
  const showingGuide = () => guide() || !current();
  const normal = () => !showingGuide() && !reference();
  const size = signal(15);
  const zoom = (amount: number) => size.update(value => Math.min(22, Math.max(12, value + amount)));
  function dismiss() { drawer.set(false); guide.set(false); }
  function toggleGuide() { drawer.set(false); reference.set(false); guide.set(!guide()); }
  const panel = () => <Sidebar model={model} dismiss={dismiss} guide={showingGuide()} toggleGuide={toggleGuide} />;
  effect(() => {
    if (!narrow()) drawer.set(false);
    const state = current();
    if (state?.mode() === "split" && !canSplit()) state.mode.set("edit");
  });
  const more = (id: string) => {
    menu.set(false);
    if (id === "save-as") void model.write(true);
    if (id === "close") void model.close();
    if (id === "smaller") zoom(-1);
    if (id === "larger") zoom(1);
    if (id === "reset") size.set(15);
  };
  return <View testID="editor-workspace" style={{ flex: 1, flexDirection: "row", backgroundColor: token("card") }}
    onLayout={layout.onLayout}>
    <ToolbarSettings settings={toolbars} />
    <If when={sidebar()}>
      <View style={{ width: 224, borderRightWidth: 1, borderColor: token("border") }}>{panel()}</View>
    </If>
    <If when={narrow()}>
      <Sheet open={drawer()} onOpenChange={drawer.set} testID="editor-drawer" side="left">{panel()}</Sheet>
    </If>
    <View style={{ flex: 1, minWidth: 0 }}>
      <View style={{ ...row, gap: 10, minHeight: 62, paddingHorizontal: 16, borderBottomWidth: 1, borderColor: token("border") }}>
        <Tool icon="rail" testID="editor-rail" label="文档目录" text={narrow()} action={() => {
          if (narrow()) drawer.set(true); else rail.set(!rail());
        }} />
        <View style={{ ...row, flex: 1, gap: 7, minWidth: 0 }}>
          <If when={normal() && !compact()}>
            <SymbolIcon name={current()?.sample() ? samples.find(s => s.id === current()?.sample()?.id)!.icon : "file"}
              color={token("primary")} size={18} />
          </If>
          <Text testID="editor-name" style={{ fontSize: 15, fontWeight: "600", color: token("foreground"), numberOfLines: 1,
            textOverflow: "ellipsis-middle", flexShrink: 1 }}>
            {reference() ? "示例代码" : showingGuide() ? "使用指南" : current()?.name()}
          </Text>
          <If when={normal() && current()?.dirty()}>
            <Text testID="editor-dirty" style={{ color: token("primary"), fontSize: 12 }}>{compact() ? "●" : "未保存"}</Text>
          </If>
        </View>
        <If when={normal() && !compact()}><Modes model={model} wide={canSplit()} /></If>
        <Button testID="editor-reference-toggle" size="small" appearance="subtle" disabled={blocked()}
          iconStart={<SymbolIcon name={reference() ? "close" : "code"} size={16} />}
          label={reference() ? "返回" : "示例代码"} onPress={() => reference.set(!reference())} />
        <If when={normal()}>
          <Button testID="studio-save" label="保存" size="small" disabled={blocked()} onPress={() => model.write()}
            iconStart={<SymbolIcon name="save" color={token("primary-foreground")} size={15} />} />
          <Menu open={menu()} onOpenChange={menu.set} disabled={blocked()} align="end"
            trigger={<Button testID="editor-more" label="•••" accessibilityLabel="更多文件操作" appearance="subtle" size="small" />}
            items={[
              { id: "save-as", label: "另存为…", testID: "studio-save-as", shortcut: keymap.label("mod+shift+s") },
              { id: "larger", label: "增大字号", disabled: size() >= 22, testID: "font-up" },
              { id: "smaller", label: "减小字号", disabled: size() <= 12, testID: "font-down" },
              { id: "reset", label: "恢复默认字号", disabled: size() === 15 },
              { id: "close", label: "关闭文档", testID: "studio-close", shortcut: keymap.label("mod+w") },
            ]} onSelect={more} />
        </If>
        <If when={showingGuide() && !reference() && current()}>
          <Button testID="guide-return" label="返回文档" size="small" onPress={dismiss} />
        </If>
      </View>
      <View style={{ flex: 1, gap: 10, paddingHorizontal: compact() ? 12 : 18, paddingTop: 10 }}>
        <If when={normal() && compact()}>
          <View style={{ alignItems: "flex-start" }}><Modes model={model} wide={false} /></View>
        </If>
        <If when={reference()}>
          <Reference state={showingGuide() ? null : current()} close={() => reference.set(false)} />
        </If>
        <If when={showingGuide() && !reference() && !model.busy()}><Guide /></If>
        <Each of={model.documents()}>{item =>
          <Page state={item()} toolbar={item().rich ? toolbars.note : toolbars.source} model={model} fontSize={size()} showing={normal() && current() === item()} />
        }</Each>
        <If when={!toolbars.panel() && !!toolbars.failedSave()}>
          <View style={{ ...row, gap: 10 }}>
            <Text accessibilityLiveRegion="polite" style={{ ...caption(), color: token("destructive") }}>工具栏设置未保存</Text>
            <Button testID="retry-toolbar-save" label="重试" appearance="secondary" size="small"
              onPress={() => void toolbars.failedSave()?.flush()} />
          </View>
        </If>
        <If when={!!error()}>
          <View style={{ ...row, gap: 8 }}>
            <Text testID="studio-error" accessibilityLiveRegion="polite"
              style={{ flex: 1, fontSize: 13, lineHeight: 20, color: token("destructive") }}>{error()}</Text>
            <Tool icon="close" label="关闭提示" testID="error-dismiss" action={() => error.set("")} />
          </View>
        </If>
      </View>
      <View style={{ ...row, gap: 12, paddingHorizontal: 20, height: 38 }}>
        <Text testID="studio-message" accessibilityLiveRegion="polite" style={{ ...caption(), flex: 1, textOverflow: "ellipsis-middle" }}>
          {reference() ? "示例源文件  ·  只读" : showingGuide() ? "TextView  ·  document" :
            current()?.composing() ? "正在选字" : feedback() && (feedback() !== "已保存并核对" || !current()?.dirty()) ? feedback()
              : current()?.doc.path() ?? (current()?.sample() ? "示例文档  ·  保存到本地即可保留修改" : "新文档")}
        </Text>
        <If when={normal()}>
          <If when={!current()?.rich && current()?.mode() !== "read" && current()?.mode() !== "diff"}>
            <Text style={caption()}>{"行列  " + current()?.position()}</Text>
            <Divider />
          </If>
          <Text style={caption()}>{current()?.rich ? "Maomi JSON" : "UTF-8" + (current()?.doc.bom ? " BOM" : "")}</Text>
          <Text style={caption()}>{current()?.doc.lineEnding}</Text>
          <Divider />
          <Text style={caption()}>{size() + (current()?.rich ? 1 : 0) + " pt"}</Text>
        </If>
      </View>
    </View>
  </View>;
}
