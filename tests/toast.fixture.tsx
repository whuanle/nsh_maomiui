import { mount, signal, Text, View } from "nsh";
import { Button, createToastStore, ToastStack } from "../src/framework";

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

mount(() => <Fixture />);
