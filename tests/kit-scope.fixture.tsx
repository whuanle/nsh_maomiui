import { mount, signal, Text, View } from "nsh";
import {
  Button, TextField, ThemeProvider, createThemeEnvironment, useDialog, useTheme, type DesignKit,
} from "maomi-ui";
import { defineWindow, useWindowManager, WindowAdapter, WindowManagerProvider } from "maomi-ui/platform";
import { softFade } from "maomi-ui-designs/fade";
import { liquidGlass } from "maomi-ui-designs/glass";

const ink: DesignKit = {
  name: "ink", components: { Button: { class: "bg-[#314159]" } },
  transitions: { control: 72 },
  templates: { Button: (props, content) => <View testID={"ink-" + props.testID}>{content()}</View> },
};
const overlay = defineWindow({
  name: "assistant",
  kitScope: { inheritKits: false, kits: [softFade] },
  render: () => <Probe name="assistant" />,
});
function Probe(props: { name: string }) {
  const options = useTheme().transitions;
  return <View>
    <Text>{[props.name, options.control ?? "-", options.page ?? "-"].join("/")}</Text>
    <Button testID={props.name} label={props.name} />
  </View>;
}
function Source() {
  const manager = useWindowManager();
  const dialog = useDialog();
  return <View>
    <Button label="Open" onPress={() => manager.open(overlay, undefined)} />
    <Button label="Inherit" onPress={() => manager.open(overlay, undefined, { kitScope: {} })} />
    <Button label="Confirm" onPress={() => { void dialog.confirm({ title: "Overlay", testID: "scope-modal" }); }} />
  </View>;
}
function Sample() {
  const on = signal(true);
  const exclude = signal(false);
  const visible = signal(true);
  const contrast = signal(false);
  const theme = createThemeEnvironment(() => ({
    appearance: contrast() ? "highContrast" : "light", density: "compact", motion: "reduced",
  }));
  return <ThemeProvider value={theme}>
    <WindowManagerProvider>
      <WindowAdapter id="main">
        <View class="gap-1 p-2">
          <Button label="Toggle" onPress={() => on.set(!on())} />
          <Button label="Filter" onPress={() => exclude.set(!exclude())} />
          <Button label="Contrast" onPress={() => contrast.set(!contrast())} />
          <Button label="Leave" onPress={() => visible.set(false)} />
          <ThemeProvider name="ink" kits={on() ? [softFade, ink, liquidGlass] : [softFade]}
            components={{ TextField: { class: "bg-[#defabc]" } }}>
            <ThemeProvider excludeKits={exclude() ? ["ink", "liquid-glass"] : []}>
              <TextField testID="draft" />
              <Probe name="local" />
              <ThemeProvider kits={[{ name: "ink", transitions: { control: 0 } }]}>
                <Probe name="replace" />
              </ThemeProvider>
              <ThemeProvider inheritKits={false}>
                <Probe name="plain" />
                <TextField testID="explicit" />
                <ThemeProvider kits={[ink]}><Probe name="again" /></ThemeProvider>
              </ThemeProvider>
              <If when={visible()}><Source /></If>
            </ThemeProvider>
          </ThemeProvider>
        </View>
      </WindowAdapter>
    </WindowManagerProvider>
  </ThemeProvider>;
}
mount(Sample);
