import { mount, signal, Text, View } from "nsh";
import { Button } from "../src/framework/ui/controls/controls";
import { createContext, useContext } from "../src/framework/foundation/scope";
import { useAppLifecycle, usePageLifecycle, useWindowLifecycle } from "../src/framework/shell/lifecycle";
import { WindowAdapter } from "../src/framework/shell/window-adapter";
import { useWindowContext } from "../src/framework/shell/window-context";
import { createWindowManager, defineWindow, useWindowManager, WindowManagerProvider } from "../src/framework/shell/window-manager";

const Account = createContext("guest");
const events = signal<string[]>([]);
const record = (name: string) => events.update(list => [...list, name]);

const editor = defineWindow<number, string>({
  name: "editor",
  options: { title: "Edit order", defaultSize: { width: 420, height: 280 } },
  render(window) {
    const account = useContext(Account);
    const identity = useWindowContext()!;
    const blocked = signal(true);
    const message = signal("");
    const manager = useWindowManager();
    window.onBeforeClose(async reason => reason === "confirm" || !blocked());
    window.onMessage(value => message.set(String(value)));
    useWindowLifecycle({ onOpen: () => record("opened"), onClose: () => record("closed") });
    return (
      <View class="gap-2 p-3">
        <Text>{[identity.id, identity.parentId, account, window.params].join("/")}</Text>
        <Text>{message()}</Text>
        <Button label="Send self" onPress={() => manager.send(window.id, "delivered")} />
        <Button label="Allow closing" onPress={() => blocked.set(false)} />
        <Button label="Dismiss" onPress={() => { void window.close(); }} />
        <Button label="Apply" onPress={() => { void window.confirm("saved " + window.params); }} />
      </View>
    );
  },
});

function Page() {
  const manager = useWindowManager();
  const status = signal("idle");
  usePageLifecycle({
    onEnter: () => record("enter"), onLeave: () => record("leave"),
    onPause: () => record("pause"), onResume: () => record("resume"), onDispose: () => record("dispose"),
  });
  return (
    <View>
      <Text>{status()}</Text>
      <Button label="Edit" onPress={async () => {
        const result = await manager.openDialog(editor, 1042);
        status.set(result.confirmed ? result.value : result.reason);
      }} />
    </View>
  );
}

function App() {
  const manager = createWindowManager();
  const visible = signal(true);
  useAppLifecycle({
    onStart: () => record("start"), onReady: () => record("ready"),
    onBackground: () => record("background"), onResume: () => record("foreground"),
    onWake: () => record("wake"), onReopen: () => record("reopen"),
    onBeforeExit: () => { record("veto"); return false; },
  });
  return (
    <WindowManagerProvider manager={manager}>
      <WindowAdapter id="main">
        <View class="gap-2 p-3">
          <Button label="Leave" onPress={() => visible.set(false)} />
          <Account.Provider value="Alice"><If when={visible()}><Page /></If></Account.Provider>
          <Each of={events()} key="index">{event => <Text>{event()}</Text>}</Each>
        </View>
      </WindowAdapter>
    </WindowManagerProvider>
  );
}

mount(App);
