import { cleanup, mount, signal, Text, View } from "nsh";
import { Button, CommandScope } from "maomi-ui";
import { Window } from "maomi-ui/platform";
import { Editor, EditorToolbar, useEditorToolbar } from "maomi-ui-editor";
import { createRichEditor, RichEditor, useRichEditorToolbar } from "maomi-ui-editor/rich";

mount(() => {
  const locked = signal(false);
  const composing = signal(false);
  const disabled = () => locked() || composing();
  const draft = signal("");
  const status = signal("");
  const ticket = signal("A");
  const tools = useEditorToolbar({
    disabled, labels: { ticket: () => "Insert " + ticket() }, onError: (_, id) => status.set("Failed " + id),
  });
  const insert = tools.command({
    id: "ticket", label: "Ticket", shortcut: "mod+shift+j",
    execute: editor => editor.insert(ticket()),
  });
  let finish: () => void;
  const pending = tools.command({
    id: "request", label: "Request", execute: () => new Promise<void>((_, reject) => {
      status.set("In progress");
      finish = () => reject(new Error("Rejected"));
    }),
  });
  const session = createRichEditor({});
  cleanup(() => session.dispose());
  const rich = useRichEditorToolbar(session, { disabled, labels: { bold: "Strong" } });
  const inspect = rich.command({
    id: "inspect", label: "Inspect", focus: false,
    checked: editor => editor.isActive("bold"), canExecute: editor => !editor.isEmpty,
    execute: editor => status.set(editor.getMarkdown().trim()),
  });
  return <Window id="main">
    <CommandScope commands={[insert]}>
      <View style={{ padding: 12, gap: 10, flex: 1 }}>
        <EditorToolbar testID="toolbar" accessibilityLabel="Code"
          items={[insert, "separator", tools.undo, "separator", pending]}
          start={<Text>Start</Text>} end={<Text>End</Text>}
          renderItem={(action, fallback) => action.id === "ticket"
            ? <Button testID="custom" command={action} /> : fallback()} />
        <Editor testID="source" ref={tools.ref} value={draft()} onChange={draft.set} readOnly={locked()}
          onCompositionChange={e => composing.set(e.composing)} accessibilityLabel="Source" style={{ height: 90 }} />
        <EditorToolbar testID="rich" accessibilityLabel="Format" items={[rich.bold, rich.undo, rich.redo, rich.table, "spacer", inspect]} />
        <RichEditor testID="note" editor={session} editable={!locked()} accessibilityLabel="Note" style={{ height: 80 }}
          onCompositionChange={e => composing.set(e.composing)} styles={{ marks: { bold: { fontWeight: "700" } } }} />
        <View style={{ flexDirection: "row", gap: 8 }}>
          <Button testID="alternate" command={insert} label="Also insert" />
          <Button testID="rename" label="Next ticket" onPress={() => ticket.set("B")} />
          <Button testID="lock" label="Read only" onPress={() => locked.set(!locked())} />
          <Button testID="reject" label="Reject" onPress={() => finish?.()} />
        </View>
        <Text testID="status">{status()}</Text>
      </View>
    </CommandScope>
  </Window>;
});
