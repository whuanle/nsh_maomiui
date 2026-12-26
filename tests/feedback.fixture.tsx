import { mount, signal, Text, View } from "nsh";
import { Window } from "nsh/desktop";
import { Button, FeedbackProvider, useFeedback, type FeedbackEvent } from "../src/framework";
import { WindowAdapter } from "../src/framework/platform";

function Controls() {
  const { message, notify } = useFeedback();
  const actions = signal(0);
  const closed = signal(0);
  const child = signal(false);
  let late: ((event: FeedbackEvent) => void) | undefined;
  function Child() {
    const api = useFeedback();
    late = api.dispatch;
    return <Button label="child message" onPress={() => api.message.info({ key: "task", content: "child only", duration: 0 })} />;
  }
  return (
    <View style={{ flex: 1, gap: 6, alignItems: "center", justifyContent: "center" }}>
      <Button label="start" onPress={() => message.loading({ key: "task", content: "working", duration: 0 })} />
      <Button label="finish" onPress={() => message.success({ key: "task", content: "saved", duration: 0.8,
        onClose: () => closed.update(n => n + 1) })} />
      <Button label="another" onPress={() => message.warning("check again", 0)} />
      <Button label="notify" onPress={() => notify.success({ key: "task", title: "ready", description: "three rows", duration: 0,
        action: { text: "open result", onClick: () => actions.update(n => n + 1) } })} />
      <Button label="move" onPress={() => notify.error({ key: "task", title: "failed", duration: 0, placement: "bottomLeft" })} />
      <Button label="restart" onPress={() => {
        message.destroy("task");
        message.info({ key: "task", content: "restarted", duration: 0 });
      }} />
      <Button label="burst" onPress={() => {
        for (let i = 1; i <= 5; i++) message.info("item " + i, 0);
      }} />
      <Button label="clear" onPress={() => { message.destroy(); notify.destroy(); }} />
      <Button label="toggle child" onPress={() => child.set(!child())} />
      <Button label="late event" onPress={() => late?.({ kind: "message", key: "task", level: "success", text: "too late" })} />
      <Text>{`actions ${actions()} closed ${closed()}`}</Text>
      <WindowAdapter id="child" parent="main" open={child()} onOpenChange={child.set}>
        <Child />
      </WindowAdapter>
    </View>
  );
}

mount(() => <Window id="main"><FeedbackProvider><Controls /></FeedbackProvider></Window>);
