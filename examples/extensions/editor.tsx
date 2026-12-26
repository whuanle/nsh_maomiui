import { mount, signal, View } from "nsh";
import { Window } from "maomi-ui/platform";
import { DiffView, Editor } from "maomi-ui-editor";

mount(() => {
  const original = "const count = 1;";
  const draft = signal("const count = 2;");
  return (
    <Window id="main">
      <View style={{ flex: 1, padding: 12, gap: 12 }}>
        <Editor testID="editor" accessibilityLabel="Draft" value={draft()} onChange={draft.set}
          style={{ height: 100 }} />
        <DiffView testID="diff" accessibilityLabel="Changes" before={original} after={draft()}
          style={{ height: 120 }} />
      </View>
    </Window>
  );
});
