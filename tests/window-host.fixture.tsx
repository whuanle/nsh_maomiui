import { mount, signal, Text, View } from "nsh";
import { Button, useWindowInfo } from "../src/framework";
import { defineWindow, useWindowContext, useWindowLifecycle, useWindowManager, WindowHost, WindowManagerProvider } from "../src/framework/app";
import { WindowAdapter } from "../src/framework/platform";

function camera(name: string) {
  return { name, frame: signal(0) };
}

const running = signal(0);
const monitor = defineWindow<ReturnType<typeof camera>, number>({
  name: "monitor", multiple: true,
  options: { title: "Monitor", defaultSize: { width: 440, height: 340 } },
  preview(ctx) {
    return <Text>{"Preview " + ctx.params.name + " " + ctx.params.frame()}</Text>;
  },
  render(win) {
    const info = useWindowInfo();
    const owner = useWindowContext()!;
    const manager = useWindowManager();
    const { frame, name } = win.params;
    const status = signal("");
    const blocked = signal(false);
    const width = signal(0);
    useWindowLifecycle({
      onOpen: () => running.update(n => n + 1),
      onClose: () => running.update(n => n - 1),
      onBoundsChange: bounds => width.set(bounds.size.width),
    });
    win.onMessage(message => status.set(String(message)));
    win.onBeforeClose(() => !blocked());
    return (
      <View style={{ gap: 3 }}>
        <Text>{[win.mode, name, frame(), owner.parentId ?? "root", owner.id === info.id].join("/")}</Text>
        <Text>{name + " " + Math.round(info.size.width) + "x" + Math.round(info.size.height)}</Text>
        <Text>{name + " bounds " + width()}</Text>
        <Text>{status()}</Text>
        <Button label={"Next " + name} onPress={() => frame.update(n => n + 1)} />
        <Button label={"Send " + name} onPress={() => manager.send(win.id, "Message " + name)} />
        <If when={win.mode === "embedded"}>
          <Button label={"Resize " + name} onPress={() => status.set("Resize " + info.setSize({ width: 100 }))} />
          <Button label={"Pop " + name} onPress={() => { if (!win.popOut()) status.set("Inline only"); }} />
          <If when={!win.canPopOut}><Text>{"Single surface " + name}</Text></If>
        </If>
        <Button label={"Guard " + name} onPress={() => blocked.set(!blocked())} />
        <Button label={"Finish " + name} onPress={() => { void win.confirm(frame()); }} />
      </View>
    );
  },
});

function Dashboard() {
  const a = camera("A");
  const b = camera("B");
  const c = camera("C");
  const active = signal(true);
  const result = signal("idle");
  return (
    <View style={{ gap: 6 }}>
      <Button label="Toggle B" onPress={() => active.set(!active())} />
      <Text>{result()}</Text>
      <WindowHost window={monitor} id="camera-c" mode="preview" params={c} openOnPress style={{ height: 48 }} />
      <View style={{ flexDirection: "row", gap: 8 }}>
        <WindowHost window={monitor} id="camera-a" params={a} mode="embedded" style={{ width: 300, height: 360 }}
          onResult={value => { if (value.confirmed) result.set("Confirmed " + value.value); }} />
        <WindowHost window={monitor} id="camera-b" params={b} active={active()} style={{ width: 300, height: 360 }} />
      </View>
    </View>
  );
}

function Main() {
  const visible = signal(true);
  const manager = useWindowManager();
  return (
    <View style={{ gap: 6 }}>
      <Text>{"Running " + running() + " managed " + manager.windows().length}</Text>
      <Button label="Toggle dashboard" onPress={() => visible.set(!visible())} />
      <If when={visible()}><Dashboard /></If>
    </View>
  );
}
mount(() => (
  <WindowManagerProvider>
    <WindowAdapter id="main" title="Dashboard" defaultSize={{ width: 720, height: 680 }}>
      <Main />
    </WindowAdapter>
  </WindowManagerProvider>
));
