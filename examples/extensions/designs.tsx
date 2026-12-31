import { mount, signal, Text, View } from "nsh";
import { ThemeProvider } from "maomi-ui";
import { Window } from "maomi-ui/platform";
import { DesignProvider, LikeButton, Loader, MotionSwitch } from "maomi-ui-designs";
import { paper } from "maomi-ui-designs/paper";
import { GlassSurface, liquidGlass } from "maomi-ui-designs/glass";
import { desktopTools, ToolLauncher } from "maomi-ui-designs/desktop";
import { softFade } from "maomi-ui-designs/fade";

mount(() => {
  const section = signal("Reading list");
  const tabs = ["Reading list", "Saved"].map(label => ({ key: label, label }));
  return (
    <Window id="main">
      <ThemeProvider kits={[desktopTools, liquidGlass, softFade]}>
        <DesignProvider design={paper}>
          <GlassSurface testID="glass-demo" tone="light" style={{ padding: 24 }}>
            <View style={{ gap: 12 }}>
              <ToolLauncher testID="tools" items={tabs} selected={section()} onLaunch={section.set} />
              <MotionSwitch testID="motion-demo" value={section()} render={title => <Text>{title}</Text>} />
              <LikeButton testID="like" count={128} />
              <Loader testID="loader" />
            </View>
          </GlassSurface>
        </DesignProvider>
      </ThemeProvider>
    </Window>
  );
});
