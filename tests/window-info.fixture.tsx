import { mount, signal, Text, View, type Size } from "nsh";
import { availableHeight, availableWidth, Button, screenSize, useWindowInfo, windowSize } from "../src/framework";
import { canMount, Window, WindowAdapter } from "../src/framework/platform";

function dimensions({ width, height }: Size) {
  return Math.round(width) + "x" + Math.round(height);
}

function Metrics() {
  const info = useWindowInfo();
  const result = signal("");
  const id = info.id ?? "surface";
  return (
    <View style={{ gap: 4 }}>
      <Text>{info.os}</Text>
      <Text>{id + " " + dimensions(info.size) + " " + info.orientation}</Text>
      <Text>{id + " direct " + dimensions(windowSize())}</Text>
      <Text>{id + " safe " + dimensions(info.availableSize)}</Text>
      <Text>{id + " margin " + availableWidth(8) + "x" + availableHeight(8)}</Text>
      <Text>{id + " clamped " + availableWidth(9999) + "x" + availableHeight(9999)}</Text>
      <Text>{id + " " + info.screenSource + " " + dimensions(info.screenSize)}</Text>
      <Text>{id + " screen " + dimensions(screenSize())}</Text>
      <Text>{id + " " + (info.state?.mode ?? "none") + " " + info.canResize}</Text>
      <Button label="Resize" testID={id + "-resize"} onPress={() => result.set(String(info.setSize({ width: 520 })))} />
      <Button label="Invalid" testID={id + "-invalid"} onPress={() => result.set(String(
        info.setSize({}) || info.setSize({ width: 320, height: 0 }) || info.setSize({ width: NaN })
      ))} />
      <Text>{id + " sent " + result()}</Text>
    </View>
  );
}

function Example() {
  const open = signal(false);
  return (
    <View style={{ flex: 1 }}>
      <Metrics />
      <If when={canMount("Window")}>
        <Button label="Child" onPress={() => open.set(true)} />
        <WindowAdapter id="child" parent="main" open={open()} onOpenChange={open.set}
          defaultSize={{ width: 400, height: 350 }} minSize={{ width: 300, height: 300 }}>
          <Metrics />
        </WindowAdapter>
      </If>
    </View>
  );
}

mount(() => <Window id="main"><Example /></Window>);
