import { cleanup, mount, signal, View } from "nsh";
import { Window } from "maomi-ui/platform";
import { EditorToolbar } from "maomi-ui-editor";
import { createRichEditor, RichEditor, useRichEditorToolbar } from "maomi-ui-editor/rich";

mount(() => {
  const editor = createRichEditor({ content: "Extension note" });
  cleanup(() => editor.dispose());
  const composing = signal(false);
  const tools = useRichEditorToolbar(editor, { disabled: composing, labels: { bold: "Strong" } });
  const signature = tools.command({
    id: "signature", label: "Sign", execute: note => note.insertContent("— Maomi"),
  });
  return (
    <Window id="main">
      <View style={{ padding: 12, gap: 8 }}>
        <EditorToolbar testID="formatting" accessibilityLabel="Formatting"
          items={[tools.bold, tools.italic, "separator", signature, "spacer", tools.undo, tools.redo]} />
        <RichEditor editor={editor} accessibilityLabel="Note" style={{ height: 120 }}
          onCompositionChange={event => composing.set(event.composing)} />
      </View>
    </Window>
  );
});
