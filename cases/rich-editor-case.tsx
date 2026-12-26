import { cleanup, mount, signal, Text, token, View } from "nsh";
import { Button, Toggle, typography } from "../src/framework";
import { createRichEditor, RichEditor, StarterKit, type RichNodeJSON } from "../src/framework/experimental";
import { Window } from "../src/framework/platform";

function Note() {
  const editor = createRichEditor({ extensions: [StarterKit] });
  const locked = signal(false);
  const snapshot = signal<RichNodeJSON | null>(null);
  const markdown = signal("");
  const bold = signal(false);
  const undo = signal(false);
  const redo = signal(false);
  const stopRevision = editor.on("revision", () => {
    bold.set(editor.isActive("bold"));
    undo.set(editor.undoDepth > 0);
    redo.set(editor.redoDepth > 0);
  });
  const stopUpdate = editor.on("update", () => markdown.set(editor.getMarkdown().trimEnd()));
  cleanup(() => {
    stopRevision();
    stopUpdate();
    editor.dispose();
  });

  function run(action: "bold" | "undo" | "redo" | "restore") {
    if (locked()) return;
    if (action === "restore") {
      const saved = snapshot();
      if (saved) editor.setContent(saved);
    } else if (action === "bold") {
      editor.run({ command: "toggleMark", name: "bold" });
    } else {
      editor.run({ command: action });
    }
    editor.focus();
  }

  return (
    <View style={{ flex: 1, padding: 24, gap: 14, backgroundColor: token("background") }}>
      <Text style={{ ...typography.heading, color: token("foreground"), fontWeight: "600" }}>富文本便笺</Text>
      <Text style={{ ...typography.body, color: token("muted-foreground") }}>
        选中文字后加粗。在下方查看 Markdown。快照仅在当前窗口有效。
      </Text>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
        <Toggle label="加粗" testID="bold" pressed={bold()} disabled={locked()} onPressedChange={() => run("bold")} />
        <Button label="撤销" testID="undo" appearance="secondary" disabled={locked() || !undo()} onPress={() => run("undo")} />
        <Button label="重做" testID="redo" appearance="secondary" disabled={locked() || !redo()} onPress={() => run("redo")} />
        <Toggle label="只读" testID="lock" pressed={locked()} onPressedChange={next => { locked.set(next); editor.focus(); }} />
        <Button label={snapshot() ? "更新快照" : "保存快照"} testID="snapshot" disabled={locked()}
          onPress={() => { snapshot.set(editor.getJSON()); editor.focus(); }} />
        <Button label="恢复快照" testID="restore" appearance="secondary" disabled={locked() || !snapshot()} onPress={() => run("restore")} />
      </View>
      <RichEditor testID="note" editor={editor} editable={!locked()} accessibilityLabel="便笺正文"
        styles={{
          content: { padding: 16, color: token("foreground"), fontSize: 16, lineHeight: 24 },
          placeholder: { color: token("muted-foreground") },
          caret: { backgroundColor: token("primary"), width: 2 },
          selection: { backgroundColor: token("accent") },
          marks: { bold: { fontWeight: "700" } },
        }}
        placeholder="输入便笺内容…" style={{ flex: 1, backgroundColor: token("card"), borderColor: token("border"), borderWidth: 1, borderRadius: 6 }} />
      <Text style={{ ...typography.body, color: token("foreground"), numberOfLines: 4 }}>
        {"Markdown · " + (markdown() || "空白")}
      </Text>
    </View>
  );
}

mount(() => <Window id="main" title="富文本便笺" defaultSize={{ width: 780, height: 550 }}><Note /></Window>);
