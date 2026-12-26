import { cleanup, mount, platform, signal, Text, View } from "nsh";
import { canMountWebView } from "../src/extensions/webview";
import { Button } from "../src/framework";
import { Editor } from "../src/extensions/editor";
import { canMount, createNavStack, NavPage, NavStack, PlatformGate, Window } from "../src/framework/platform";

function AdapterFixture() {
  const stack = createNavStack(["Home"]);
  const route = signal("Home");
  const request = signal("none");
  const enabled = signal(false);
  const version = signal(0);
  const source = signal("Current");
  const disposed = signal(0);
  let previous: (() => void) | undefined;
  return (
    <View style={{ flex: 1, padding: 16, gap: 8 }}>
      <Text>{platform.name + "/" + platform.os}</Text>
      <Text>{"desktop " + canMount("Window") + "/" + canMount("MenuBar") + "/" + canMount("Tray")}</Text>
      <Editor accessibilityLabel="Veto" testID="veto" value="saved" onChange={request.set} style={{ height: 80 }} />
      <Text>{"Proposal " + request()}</Text>
      <Button label="Enable" onPress={() => enabled.update((value) => !value)} />
      <Button label="Replace" onPress={() => version.update((value) => value + 1)} />
      <Button label="Switch source" onPress={() => source.set("New")} />
      <Button label="Previous error" onPress={() => previous?.()} />
      <Text>{"Disposed " + disposed()}</Text>
      <PlatformGate feature="Canvas" enabled={enabled()} resourceKey={version()} fallback={<Text>Static summary</Text>}
        render={(fail) => {
          const label = source() + " error";
          cleanup(() => {
            previous = fail;
            disposed.update((value) => value + 1);
          });
          return <Button label={label} onPress={fail} />;
        }} />
      <PlatformGate feature={canMountWebView} fallback={<Text>WebView denied</Text>}
        render={() => <Text>WebView allowed</Text>} />
      <Text>{"Route " + route()}</Text>
      <NavStack state={stack} style={{ flex: 1 }} onChange={({ routes }) => route.set(routes.join("/"))}>
        {(name) => (
          <NavPage header={<Text>{name}</Text>}>
            {name === "Home"
              ? <Button label="Details" onPress={() => stack.push("Detail")} />
              : <Button label="Back" onPress={() => stack.pop()} />}
          </NavPage>
        )}
      </NavStack>
    </View>
  );
}

mount(() => <Window id="main"><AdapterFixture /></Window>);
