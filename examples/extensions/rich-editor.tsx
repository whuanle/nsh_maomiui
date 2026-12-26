import { cleanup, mount } from "nsh";
import { Window } from "maomi-ui/platform";
import { createRichEditor, RichEditor } from "maomi-ui-rich-editor";

mount(() => {
  const editor = createRichEditor({ content: "Extension note" });
  cleanup(() => editor.dispose());
  return (
    <Window id="main">
      <RichEditor editor={editor} accessibilityLabel="Note" style={{ height: 120 }} />
    </Window>
  );
});
