import { mount, signal, View } from "nsh";
import { Window } from "maomi-ui/platform";
import { ChatComposer, MarkdownPart } from "maomi-ui-chat";

mount(() => {
  const draft = signal("");
  const answer = signal("Chat preview");
  return (
    <Window id="main">
      <View style={{ gap: 12 }}>
        <MarkdownPart text={answer()} />
        <ChatComposer value={draft()} onChange={draft.set} busy={false}
          onSubmit={text => { answer.set(text); draft.set(""); }} onStop={() => {}} />
      </View>
    </Window>
  );
});
