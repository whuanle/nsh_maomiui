import { mount, signal, Storage, Text, View } from "nsh";
import { Window } from "nsh/desktop";
import { App } from "../src/App";
import { Button } from "../src/framework";

mount(() => {
  const writes = signal(0);
  let read!: (value: string) => void;
  let complete!: () => void;
  let fail!: () => void;
  const storage = {
    getItem: () => new Promise<string>((resolve) => { read = resolve; }),
    async setItem(key: string, value: string) {
      writes.update((count) => count + 1);
      if (writes() === 1) throw new Error("storage full");
      if (writes() === 2) await new Promise<void>((resolve, reject) => {
        complete = resolve;
        fail = () => reject(new Error("storage full"));
      });
      await Storage.setItem(key, value);
    },
  };
  return (
    <Window id="main">
      <View style={{ flex: 1 }}>
        <Button label="resolve read" onPress={() => read(JSON.stringify({ locale: "zh-CN", density: "compact", notifications: true }))} />
        <Button label="resolve write" onPress={() => complete()} />
        <Button label="fail write" onPress={() => fail()} />
        <Text>{`writes ${writes()}`}</Text>
        <App settingsStorage={storage} />
      </View>
    </Window>
  );
});
