import { mount, signal, Text, View } from "nsh";
import { Button } from "../src/framework/ui/controls/controls";
import { CustomWindow } from "../src/framework/shell/custom-window";
import { WindowAdapter } from "../src/framework/shell/window-adapter";
import { useWindowContext } from "../src/framework/shell/window-context";
import {
  defineWindow, UnsupportedWindowError, useWindowManager, WindowManagerProvider,
} from "../src/framework/shell/window-manager";
import { supportsNativeWindow } from "../src/framework/platform/window-info";

const activity = signal<string[]>([]);
const record = (name: string) => activity.update(events => [...events, name]);
const editor = defineWindow({
  name: "editor",
  render(window) {
    const allowed = signal(false);
    window.onBeforeClose(async reason => {
      record("guard-" + reason);
      return allowed();
    });
    return <Button label="Allow closing" onPress={() => allowed.set(true)} />;
  },
});

const required = defineWindow<number>({
  name: "studio", requireNative: true,
  restore: (params): params is number => typeof params === "number",
  render: () => <Text>Native studio</Text>,
});

function OpenChild() {
  const manager = useWindowManager();
  const parent = useWindowContext()!.id;
  return <Button label={"Edit from " + parent} onPress={async () => {
    const result = await manager.open(editor, undefined, { parent }).result;
    if (!result.confirmed) record("result-" + result.reason);
  }} />;
}

function Report() {
  const manager = useWindowManager();
  const check = async () => {
    try { manager.open(required, 42); }
    catch (error) {
      if (!(error instanceof UnsupportedWindowError)) throw error;
      record(error.reason);
    }
    try { await manager.openDialog(editor, undefined, { requireNative: true }); }
    catch (error) {
      if (!(error instanceof UnsupportedWindowError)) throw error;
      record(error.code);
    }
    const count = manager.restore({ version: 1, windows: [
      { id: "studio", name: "studio", parentId: null, params: 42 },
    ] });
    record("restored-" + count);
  };
  return <View>
    <Each of={activity()} key="index">{event => <Text>{event()}</Text>}</Each>
    <If when={!supportsNativeWindow}>
      <Button label="Try native" onPress={check} />
      <OpenChild />
    </If>
  </View>;
}

mount(() => (
  <WindowManagerProvider>
    <WindowAdapter id="main"><Report /></WindowAdapter>
    <If when={supportsNativeWindow}>
      <WindowAdapter id="adapter" onClosed={reason => record("adapter-" + reason)}>
        <OpenChild />
      </WindowAdapter>
      <CustomWindow id="custom" title="Custom" systemControls onOpenChange={event => record("custom-" + event.reason)}>
        <OpenChild />
      </CustomWindow>
    </If>
  </WindowManagerProvider>
));
