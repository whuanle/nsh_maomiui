import { mount, signal, Text, View, type NotificationPermission } from "nsh";
import { Button } from "../src/framework/ui/controls/controls";
import { createPlatformServices, useCapability } from "../src/framework/platform";

function App() {
  let permission: NotificationPermission = "default";
  const services = createPlatformServices({
    camera: {
      async permission() { return permission; },
      async requestPermission() { permission = "granted"; return permission; },
      async capture() { return null; },
    },
  });
  const camera = useCapability("camera", services);
  const status = signal("idle");
  return (
    <View class="gap-3 p-4">
      <Button label="Request" onPress={() => { void camera.requestPermission(); }} />
      <Button label="Revoke outside" onPress={() => { permission = "denied"; }} />
      <Button label="Pick" onPress={async () => {
        const result = await services.picker.files();
        status.set(result.ok ? result.value[0].name : result.reason);
      }} />
      <Text>{"Camera: " + camera.status()}</Text>
      <Text>{"Network: " + services.network().kind}</Text>
      <Text>{status()}</Text>
    </View>
  );
}

mount(App);
