import { mount, signal, Text, View } from "nsh";
import { Window } from "nsh/desktop";
import { Button, createThemeEnvironment, ThemeProvider } from "maomi-ui";
import { GlassDock, GlassSurface } from "maomi-ui-designs/glass";
import { MotionSwitch } from "maomi-ui-designs";

function Preview() {
  const contrast = signal(false);
  const selection = signal("A");
  const theme = createThemeEnvironment(() => ({
    appearance: contrast() ? "highContrast" : "light", motion: "reduced", density: "standard",
  }));
  return (
    <ThemeProvider value={theme}>
      <View style={{ padding: 20 }}>
        <Button label="Contrast" onPress={() => contrast.set(!contrast())} />
        <GlassSurface testID="panel" material="liquid" fillOpacity={0.5} blur={22}>
          <MotionSwitch value={selection()} mode="out-in" preset="flipX" duration={4000}
            render={key => <Text>{"Scene " + key}</Text>} />
        </GlassSurface>
        <GlassDock value={selection()} onValueChange={selection.set}
          items={["A", "B", "C"].map(key => ({
            key, label: "Select " + key, disabled: key === "C", testID: "tab-" + key,
            icon: color => <Text style={{ color }}>{key}</Text>,
          }))} />
      </View>
    </ThemeProvider>
  );
}

mount(() => <Window id="main"><Preview /></Window>);
