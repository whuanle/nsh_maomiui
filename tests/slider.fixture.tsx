import { mount, signal, Text, View } from "nsh";
import { Slider } from "../src/framework";

mount(() => {
  const range = signal<[number, number]>([20, 50]);
  const height = signal(5);
  const last = signal("");
  return (
    <View style={{ padding: 20, gap: 16 }}>
      <Slider min={0} max={100} step={10} value={range()} testID="range"
        startAccessibilityLabel="Lower" accessibilityLabel="Upper"
        onChange={next => { if (Array.isArray(next)) range.set(next); }}
        onChangeEnd={value => last.set(String(value))} />
      <Text>{"Range " + range().join("-")}</Text>
      <Slider orientation="vertical" marks={[0, 5, 10]} min={0} max={10} step={1}
        testID="volume" accessibilityLabel="Volume" value={height()}
        onChange={next => { if (typeof next === "number") height.set(next); }}
        onChangeEnd={value => last.set(String(value))} />
      <Text>{"Volume " + height()}</Text>
      <Text>{"End " + last()}</Text>
    </View>
  );
});
