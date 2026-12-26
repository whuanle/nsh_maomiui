import { mount, signal, Text, View } from "nsh";
import { PlatformGate, Window } from "maomi-ui/platform";
import { canMountWebView, WebView } from "maomi-ui-webview";

mount(() => {
  const loaded = signal(false);
  return (
    <Window id="main">
      <PlatformGate feature={canMountWebView} fallback={<Text testID="offline">Offline preview</Text>}
        render={fail => (
          <View style={{ flex: 1 }}>
            <WebView testID="page" html="<p>Offline preview</p>" allowNavigation={[]} javaScriptEnabled={false}
              onLoad={() => loaded.set(true)} onError={fail} style={{ height: 120 }} />
            <Text>{loaded() ? "Preview loaded" : "Loading"}</Text>
          </View>
        )} />
    </Window>
  );
});
