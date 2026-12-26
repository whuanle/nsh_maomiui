import { host, mount, signal, Text, View } from "nsh";
import { Button, createToastStore, type ToastRecord, ToastStack } from "../src/framework";

// Keep the same toast mounted until the test finishes pressing it. The live
// store's exit timer could otherwise remove the button between driver steps.
function HeldExit() {
  const items = signal<ToastRecord[]>([
    { id: "saved", title: "saved", tone: "neutral", actionLabel: "undo", status: "present" },
  ]);
  const actions = signal(0);
  const dismissals = signal(0);
  return (
    <View style={{ flex: 1 }}>
      <Text>{items()[0]?.status ?? "empty"}</Text>
      <Text>{`actions ${actions()} dismissals ${dismissals()}`}</Text>
      <Button label="finish exit" onPress={() => items.set([])} />
      <ToastStack items={items()} onAction={() => actions.update(n => n + 1)} onDismiss={() => {
        dismissals.update(n => n + 1);
        items.set([{ ...items()[0], status: "ending" }]);
      }} />
    </View>
  );
}

function Fixture() {
  const mounted = signal(true);
  const expired = signal(0);
  let store!: ReturnType<typeof createToastStore>;
  function Stack() {
    store = createToastStore(3, () => expired.update(n => n + 1));
    const actions = signal(0);
    const replace = () => store.show({ id: "same", title: "replaceable", actionLabel: "replace", tone: "neutral" });
    return (
      <View style={{ flex: 1 }}>
        <Button label="push" onPress={() => store.show({ title: "message", tone: "neutral", duration: 1000 })} />
        <Button label="pause" onPress={() => store.pause(true)} />
        <Button label="resume" onPress={() => store.pause(false)} />
        <Button label="start replacement" onPress={replace} />
        <Text>{store.items()[0]?.status ?? "empty"}</Text>
        <Text>{`actions ${actions()}`}</Text>
        <ToastStack items={store.items()} onDismiss={store.dismiss} onAction={() => {
          actions.update(n => n + 1);
          if (actions() === 1) replace();
        }} />
      </View>
    );
  }
  return (
    <View style={{ flex: 1 }}>
      <If when={mounted()}><Stack /></If>
      <Button label="unmount" onPress={() => mounted.set(false)} />
      <Text>{`expired ${expired()}`}</Text>
      <If when={!mounted()}><Text>{store.disposed ? "disposed" : "live"}</Text></If>
    </View>
  );
}

mount(() => host.params.holdExit ? <HeldExit /> : <Fixture />);
