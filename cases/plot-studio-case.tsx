import { mount, Scroll, signal, Text, token, View } from "nsh";
import { currentWindow, isAvailable } from "nsh/desktop";
import { Window } from "maomi-ui/platform";
import { Button, createThemeEnvironment, ThemeProvider, typography } from "maomi-ui";
import { PlotStudio } from "./plot-studio";

function Dashboard() {
  const win = isAvailable ? currentWindow() : null;
  const light = signal(true);
  const theme = createThemeEnvironment(() => ({ appearance: light() ? "light" : "dark", density: "standard", motion: "normal" }));
  return (
    <ThemeProvider value={theme}>
      <Scroll style={{ flex: 1, backgroundColor: token("background") }} contentStyle={{ padding: 20, gap: 14 }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
          <Text style={{ ...typography.heading, fontWeight: "700", flexGrow: 1, color: token("foreground") }}>Maomi Plot</Text>
          <Button testID="plot-theme" size="small" label={light() ? "深色" : "浅色"} appearance="secondary" onPress={() => light.set(!light())} />
          {win ? <Button size="small" label={win.state()?.mode === "fullScreen" ? "退出全屏" : "全屏"} appearance="secondary"
            onPress={() => win.setMode(win.state()?.mode === "fullScreen" ? "normal" : "fullScreen")} /> : null}
        </View>
        <PlotStudio />
      </Scroll>
    </ThemeProvider>
  );
}

mount(() => <Window id="main" title="Maomi Plot" defaultSize={{ width: 1120, height: 830 }}><Dashboard /></Window>);
