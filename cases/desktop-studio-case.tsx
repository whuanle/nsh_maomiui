import { cleanup, mount, Scroll, signal, Text, token, View } from "nsh";
import { Button, createThemeEnvironment, ThemeProvider, typography } from "maomi-ui";
import { desktopTools } from "maomi-ui-designs/desktop";
import { Application } from "nsh/desktop";
import { Window } from "maomi-ui/platform";
import { DesktopStudio } from "./desktop-studio";

mount(() => {
  let guard: (() => Promise<boolean>) | undefined;
  async function close() {
    if (!guard || await guard()) Application.quit();
    else Application.cancelQuitRequest();
  }
  cleanup(Application.on("quitRequest", close));
  const dark = signal(false);
  const compact = signal(false);
  const reduced = signal(false);
  const theme = createThemeEnvironment(() => ({
    appearance: dark() ? "dark" : "light", density: compact() ? "compact" : "standard",
    motion: reduced() ? "reduced" : "normal",
  }));
  return (
    <Window id="main" closeOnPress={false} onClosePress={close} title="Maomi Desktop" defaultSize={{ width: 1030, height: 840 }}>
      <ThemeProvider value={theme} kits={[desktopTools]}>
        <Scroll testID="desktop-scroll" style={{ flex: 1, backgroundColor: token("background") }}
          contentStyle={{ padding: 18, gap: 14 }}>
          <View style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 8 }}>
            <Text style={{ ...typography.heading, fontWeight: "700", flexGrow: 1, color: token("foreground") }}>Maomi Desktop</Text>
            <Button testID="desktop-theme" size="small" appearance="secondary" label={dark() ? "浅色" : "深色"}
              onPress={() => dark.set(!dark())} />
            <Button size="small" appearance="secondary" label={compact() ? "标准密度" : "紧凑密度"} onPress={() => compact.set(!compact())} />
            <Button size="small" appearance="secondary" label={reduced() ? "打开动效" : "减少动效"} onPress={() => reduced.set(!reduced())} />
          </View>
          <DesktopStudio onGuard={next => { guard = next; }} />
        </Scroll>
      </ThemeProvider>
    </Window>
  );
});
