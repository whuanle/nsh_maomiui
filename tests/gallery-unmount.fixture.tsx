import { mount, signal, View } from "nsh";
import { Button } from "maomi-ui";
import { Window, WindowManagerProvider } from "maomi-ui/platform";
import { NativeGallery } from "../cases/native-gallery";

mount(() => {
  const active = signal(true);
  return (
    <WindowManagerProvider>
      <Window id="main">
        <View style={{ flex: 1, padding: 16 }}>
          <Button testID="toggle-reader" label="Toggle reader" onPress={() => active.set(!active())} />
          <If when={active()}><NativeGallery /></If>
        </View>
      </Window>
    </WindowManagerProvider>
  );
});
