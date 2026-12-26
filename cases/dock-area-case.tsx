import { mount, signal, Text, token, View } from "nsh";
import { Button, TextField, typography } from "../src/framework";
import { DockArea, type DockAreaLayout, type DockAreaRef, type DockNode } from "../src/framework/experimental";
import { Window } from "../src/framework/platform";

function preset(sideBySide = false): DockAreaLayout {
  return { center: { type: "split", axis: "horizontal", children: sideBySide
    ? [{ type: "tabs", panels: ["editor"] }, { type: "tabs", panels: ["preview"] }]
    : [{ type: "tabs", panels: ["editor", "preview"] }] } };
}

function hasEditor(node: DockNode): boolean {
  return node.type === "tabs" ? node.panels.includes("editor") : node.children.some(hasEditor);
}

function Workspace() {
  let dock: DockAreaRef | undefined;
  // The document outlives a panel. Restoring its arrangement must not revert an edit.
  const draft = signal("");
  const layout = signal(preset());
  const snapshot = signal<DockAreaLayout | null>(null);
  const editing = () => hasEditor(layout().center);
  return (
    <View style={{ flex: 1, padding: 24, gap: 14, backgroundColor: token("background") }}>
      <Text style={{ ...typography.heading, color: token("foreground"), fontWeight: "600" }}>稿件工作区</Text>
      <Text style={{ ...typography.body, color: token("muted-foreground") }}>
        切换标签或左右对照稿件。布局仅在当前窗口保存，恢复布局时保留最新标题。
      </Text>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
        <Button testID="split" label="左右对照" onPress={() => layout.set(preset(true))} />
        <Button testID="toggle-editor" label={editing() ? "关闭编辑" : "重新打开编辑"} appearance="secondary"
          onPress={() => editing() ? dock?.closePanel("editor") : dock?.addPanel("editor")} />
        <Button testID="save-layout" label={snapshot() ? "更新布局" : "保存布局"} appearance="secondary"
          onPress={() => snapshot.set(layout())} />
        <Button testID="restore-layout" label="恢复布局" appearance="secondary" disabled={!snapshot()}
          onPress={() => { const saved = snapshot(); if (saved) layout.set(saved); }} />
        <Button testID="reset-layout" label="默认布局" appearance="secondary" onPress={() => layout.set(preset())} />
      </View>
      <DockArea ref={ref => { dock = ref; }} style={{ flex: 1 }} layout={layout()}
        onLayoutChange={event => layout.set(event.layout)} panels={[{ id: "preview", closable: false }]}
        groupStyle={{ backgroundColor: token("card"), borderWidth: 1, borderColor: token("border"), borderRadius: 6 }}
        tabBarStyle={{ height: 38, backgroundColor: token("secondary") }}
        tabStyle={{ width: 88, height: 38, alignItems: "center", justifyContent: "center" }}
        handleStyle={{ backgroundColor: token("border") }} handleAccessibilityLabel="调整稿件分栏"
        renderTab={({ panel, active }) => (
          <Text style={{ ...typography.body, color: token(active ? "primary" : "foreground"), fontWeight: active ? "700" : "400" }}>
            {panel === "editor" ? "编辑" : "预览"}
          </Text>
        )}
        renderPanel={({ id }) => (
          <View style={{ flex: 1, padding: 18 }}>
            {id === "editor" ? <TextField label="稿件标题" placeholder="输入标题" value={draft()} onChange={draft.set} testID="draft" />
              : <Text testID="preview" style={{ ...typography.title, color: token("foreground") }}>{"标题 · " + (draft() || "未命名")}</Text>}
          </View>
        )}
      />
    </View>
  );
}

mount(() => <Window id="main" title="稿件工作区" defaultSize={{ width: 920, height: 540 }}><Workspace /></Window>);
