import { mount, signal, View } from "nsh";
import { Button } from "maomi-ui";
import { Window } from "maomi-ui/platform";
import { DiffView, Editor, EditorToolbar, useEditorToolbar, useEditorToolbarLayout } from "maomi-ui-editor";

mount(() => {
  const original = "const count = 1;";
  const draft = signal("const count = 2;");
  const composing = signal(false);
  const tools = useEditorToolbar({ disabled: composing });
  const layout = useEditorToolbarLayout("example.editor.toolbar");
  const todo = tools.command({
    id: "todo", label: "TODO", execute: view => view.insert("// TODO "),
  });
  return (
    <Window id="main">
      <View style={{ flex: 1, padding: 12, gap: 12 }}>
        <EditorToolbar testID="source-tools" accessibilityLabel="Source actions" layout={layout.value()}
          items={[tools.undo, tools.redo, "separator", tools.toggleComment, todo]}
          end={<Button testID="compact-tools" label={layout.value().order ? "Reset" : "Compact"}
            size="small" disabled={!layout.ready()} onPress={() => {
              if (layout.value().order) void layout.reset();
              else layout.set({ order: [todo.id, tools.undo.id] });
            }} />} />
        <Editor ref={tools.ref} language="ts" onCompositionChange={event => composing.set(event.composing)}
          testID="editor" accessibilityLabel="Draft" value={draft()} onChange={draft.set}
          style={{ height: 100 }} />
        <DiffView testID="diff" accessibilityLabel="Changes" before={original} after={draft()}
          style={{ height: 120 }} />
      </View>
    </Window>
  );
});
