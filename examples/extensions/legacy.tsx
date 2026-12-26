import { mount, signal, Text, View } from "nsh";
import {
  canMount, PlatformGate, Shader, Terminal, Video, WebView, Window, type PlatformFeature, type TerminalRef, type WebViewProps,
} from "maomi-ui/platform";

import { Editor, DiffView, TextView } from "maomi-ui/editing";
import { RichEditor, EmojiPicker, ColorPicker } from "maomi-ui/experimental";
import { Plot } from "maomi-ui/plot";

const adapters = [Editor, DiffView, TextView, RichEditor, EmojiPicker, ColorPicker, Plot, Shader, Video];
const terminal: PlatformFeature = "Terminal";
const enabled: boolean = canMount(terminal);
const preview: WebViewProps = { html: "<p>Preview</p>", javaScriptEnabled: false, allowNavigation: [] };

mount(() => {
  if (adapters.some(adapter => !adapter) ||
      typeof canMount("Video") !== "boolean" || typeof canMount("Shader") !== "boolean") {
    throw new Error("Legacy platform export missing");
  }
  const loaded = signal(false);
  return (
    <Window id="main">
      <View style={{ flex: 1 }}>
        <PlatformGate feature="WebView" fallback={<Text testID="offline">Offline preview</Text>}
          render={fail => <WebView testID="page" {...preview} onLoad={() => loaded.set(true)} onError={fail} style={{ height: 120 }} />} />
        <Text>{loaded() ? "Preview loaded" : "Loading"}</Text>
        <PlatformGate feature={terminal} enabled={enabled} fallback={<Text>Local log</Text>}
          render={() => <Terminal testID="log" style={{ height: 120 }}
            ref={(ref: TerminalRef) => ref.write("Local log")} />} />
      </View>
    </Window>
  );
});
