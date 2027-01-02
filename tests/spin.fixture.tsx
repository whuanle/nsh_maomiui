import { mount, signal, Text, View } from "nsh";
import { Button } from "nsh/base";
import { Window } from "nsh/desktop";
import { LoadingBar, LoadingText, Spin } from "maomi-ui-designs";

function Counter() {
  const count = signal(0);
  return <Button testID="counter" onPress={() => count.update(n => n + 1)}>
    <Text>{"Rows " + count()}</Text>
  </Button>;
}

function Preview() {
  const pending = signal(false);
  const percent = signal<number | "auto">("auto");
  return <View style={{ gap: 14, padding: 16 }}>
    <Button testID="toggle" onPress={() => pending.set(!pending())}><Text>Toggle</Text></Button>
    <Button testID="advance" onPress={() => percent.update(p =>
      p === "auto" ? 0 : p === 0 ? 128 : "auto")}><Text>Advance</Text></Button>
    <Spin testID="region" spinning={pending()} delay={500} tip="Loading rows">
      <View style={{ width: 180, height: 80 }}><Counter /></View>
    </Spin>
    <Spin testID="progress" size="large" percent={percent()} tip="Fetching" />
    <LoadingText testID="message" text="Syncing" />
    <LoadingBar testID="track" label="Updating" />
  </View>;
}

mount(() => <Window id="main"><Preview /></Window>);
