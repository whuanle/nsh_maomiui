import { mount, signal } from "nsh";
import {
  ActionSheet, BottomSheet, Button, PullToRefresh, Text, View, type RefreshController,
} from "../src/framework";
import { Window } from "../src/framework/platform";

function App() {
  const menu = signal(false);
  const panel = signal(false);
  const selected = signal("-");
  const closes = signal(0);
  const reason = signal("-");
  const detent = signal("medium");
  const count = signal(0);
  const aborted = signal(0);
  const visible = signal(true);
  const disabled = signal(false);
  let controller: RefreshController;
  let finish: () => void;
  let fail: () => void;
  function load(abort: AbortSignal) {
    count.update(value => value + 1);
    return new Promise<void>((resolve, reject) => {
      finish = resolve;
      fail = () => reject(new Error("offline"));
      abort.addEventListener("abort", () => {
        aborted.update(value => value + 1);
        reject(new Error("cancelled"));
      });
    });
  }
  return (
    <Window id="main">
      <View class="p-2 gap-1 flex-1">
        <Text>{"selected:" + selected() + "/" + reason() + "/" + closes()}</Text>
        <Text>{"requests:" + count() + "/" + aborted()}</Text>
        <Button label="More" onPress={() => menu.set(true)} />
        <Button label="Panel" onPress={() => panel.set(true)} />
        <Button label="Again" onPress={() => { void controller.refresh(); }} />
        <Button label="Resolve" onPress={() => finish()} />
        <Button label="Reject" onPress={() => fail()} />
        <Button label="Disable" onPress={() => disabled.set(!disabled())} />
        <Button label="Unmount" onPress={() => visible.set(false)} />
        <If when={visible()}>
          <PullToRefresh testID="scroll" style={{ height: 226 }} onRefresh={load}
            buttonLabel="Reload" errorLabel="Unavailable" disabled={disabled()}
            refreshRef={value => { controller = value; }}>
            <View class="h-96"><Text>New orders</Text></View>
          </PullToRefresh>
        </If>
        <ActionSheet title="Order" open={menu()} onOpenChange={(value, why) => {
          menu.set(value);
          reason.set(why);
        }} cancelLabel="Close" onCancel={() => closes.update(n => n + 1)}
          items={[{ id: "share", label: "Share" }, { id: "remove", label: "Remove", destructive: true, disabled: true }]}
          onSelect={selected.set} />
        <BottomSheet title="Details" open={panel()} onOpenChange={value => panel.set(value)}
          detents={["medium", "large"]} grabberAccessibilityLabel="Resize"
          onDetentChange={value => detent.set(String(value))}
          footer={<Button label="Done" onPress={() => panel.set(false)} />}>
          <Text>{"size:" + detent()}</Text>
        </BottomSheet>
      </View>
    </Window>
  );
}

mount(App);
