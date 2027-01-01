import { cleanup, keymap, mount, Scroll, signal, Text, View } from "nsh";
import { Button, TextField, ThemeProvider, useTheme } from "maomi-ui";
import { defineWindow, useWindowManager, WindowAdapter, WindowHost, WindowManagerProvider, type WindowSession } from "maomi-ui/platform";
import { GlassFrame, GlassPanel, GlassProvider, liquidGlass, useGlassMaterial } from "maomi-ui-designs/glass";
import { softFade } from "maomi-ui-designs/fade";

const desk = defineWindow<string>({
  name: "film", restore: (p): p is string => typeof p === "string",
  kitScope: { excludeKits: ["liquid-glass"] },
  render(win) {
    const theme = useTheme();
    const material = useGlassMaterial();
    return <View>
      <Text>{[win.mode, win.params, theme.hasKit("liquid-glass"), theme.hasKit(softFade.name), material()?.tint].join("/")}</Text>
      <If when={win.mode === "embedded"}><Button label={win.canPopOut ? "Detach" : "Inline"} onPress={() => win.popOut()} /></If>
      <If when={win.mode !== "embedded"}><Button label="Finish" onPress={() => void win.close()} /></If>
    </View>;
  },
});
function Source() {
  const windows = useWindowManager();
  return <View>
    <Button label="Override" onPress={() => windows.open(desk, "now", { parent: null, kitScope: {} })} />
    <WindowHost window={desk} params="inline" mode="embedded" style={{ height: 106 }} />
  </View>;
}
function Sheet() {
  const windows = useWindowManager();
  const src = signal(true);
  const local = signal(true);
  const origin = signal({ x: 0, y: 0 });
  const theme = useTheme();
  let snapshot: WindowSession;
  cleanup(keymap.bind({ "mod+shift+g": () => local.set(!local()) }));
  return <View style={{ padding: 12, gap: 6 }}>
    <Text>{local() ? "glass" : "plain"}</Text>
    <GlassPanel title="Panel" testID="panel" position={origin()} onMove={origin.set} expanded onExpandedChange={() => {}}>
      <Text>{origin().x + " by " + origin().y}</Text>
    </GlassPanel>
    <Button label="Remove page" onPress={() => src.set(false)} />
    <Button label="Save" onPress={() => { snapshot = JSON.parse(JSON.stringify(windows.snapshot())); }} />
    <Button label="Restore" onPress={() => windows.restore(snapshot)} />
    <If when={src()}>
      <GlassProvider preset="amber"><ThemeProvider kits={[softFade]}><Source /></ThemeProvider></GlassProvider>
    </If>
    <ThemeProvider excludeKits={local() ? [] : ["liquid-glass"]}>
      <GlassFrame testID="frame" active={theme.hasKit("liquid-glass")} toolbar={<Text>Preset</Text>}>
        <Scroll testID="scroller" style={{ height: 132 }}>
          <View style={{ height: 115 }} />
          <TextField testID="entry" />
          <View style={{ height: 155 }} />
        </Scroll>
      </GlassFrame>
    </ThemeProvider>
  </View>;
}
mount(() => <GlassProvider preset="smoke">
  <ThemeProvider kits={[liquidGlass]}>
    <WindowManagerProvider><WindowAdapter id="main"><Sheet /></WindowAdapter></WindowManagerProvider>
  </ThemeProvider>
</GlassProvider>);
