import { cleanup, mount, signal, Text, View } from "nsh";
import { Button } from "../src/framework";
import { PlatformGate, Window } from "../src/framework/platform";

mount(() => {
  const enabled = signal(false);
  const probes = signal(0);
  const mounts = signal(0);
  const disposals = signal(0);
  const pending: Array<(available: boolean) => void> = [];
  function probe() {
    probes.update(count => count + 1);
    return new Promise<boolean>(resolve => pending.push(resolve));
  }
  function render() {
    mounts.update(count => count + 1);
    cleanup(() => disposals.update(count => count + 1));
    return <Text>Mounted</Text>;
  }
  return (
    <Window id="main">
      <View style={{ flex: 1, gap: 8 }}>
        <PlatformGate feature={() => { throw new Error("missing backend"); }}
          fallback={<Text>Sync fallback</Text>} render={render} />
        <PlatformGate feature={() => Promise.reject(new Error("unavailable"))}
          fallback={<Text>Async fallback</Text>} render={render} />
        <PlatformGate feature={probe} enabled={enabled()} pending={<Text>Checking</Text>}
          fallback={<Text>Disabled</Text>} render={render} />
        <Text>{"Probes " + probes() + " mounts " + mounts() + " disposals " + disposals()}</Text>
        <Button label="Toggle" onPress={() => enabled.update(value => !value)} />
        <Button label="Resolve oldest" onPress={() => pending.shift()?.(true)} />
      </View>
    </Window>
  );
});
