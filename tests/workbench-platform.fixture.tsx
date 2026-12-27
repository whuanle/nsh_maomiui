import { mount, Text, View, signal, type NotificationPress } from "nsh";
import { App } from "../src/App";
import { Button } from "../src/framework";
import { PlatformServicesProvider } from "../src/framework/app";
import { createPlatformServices, Window } from "../src/framework/platform";

mount(() => {
  let press: ((event: NotificationPress) => void) | undefined;
  const closed = signal("");
  const services = createPlatformServices({
    storage: {
      async getItem() {
        return JSON.stringify({ locale: "en-US", density: "compact", notifications: true });
      },
      async setItem() {},
      async removeItem() {},
    },
    notifications: {
      async permission() { return "granted"; },
      async requestPermission() { return "granted"; },
      async show() { return true; },
      async close(id) { closed.set(id); },
      on(_, listener) {
        press = listener;
        return () => { press = undefined; };
      },
    },
  });
  return (
    <PlatformServicesProvider services={services}>
      <Window id="main">
        <View style={{ flex: 1 }}>
          <Button label="Activate orders" onPress={() => press?.({ id: "workbench.orders" })} />
          <Text>{"Withdrawn " + closed()}</Text>
          <App />
        </View>
      </Window>
    </PlatformServicesProvider>
  );
});
