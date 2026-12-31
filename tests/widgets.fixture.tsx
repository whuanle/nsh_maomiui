import { Clipboard, mount, signal, Text, View } from "nsh";
import { Window } from "nsh/desktop";
import { Button, createThemeEnvironment, ThemeProvider } from "maomi-ui";
import { createPlatformServices, PlatformServicesProvider } from "maomi-ui/platform";
import { CopyButton, FavoriteButton, LikeButton, DesignProvider, ProgressRing, useCopy, useLike } from "maomi-ui-designs";
import { paper } from "maomi-ui-designs/paper";

const services = createPlatformServices({
  clipboard: {
    ...Clipboard,
    async writeText(text) {
      if (text === "slow") await new Promise(resolve => setTimeout(resolve, 350));
      if (text === "reject") return "failed";
      return text === "request" ? "requested" : "written";
    },
  },
});

function Widgets() {
  const value = signal("reject");
  const confirmed = signal("");
  const changing = signal("slow");
  const stale = useCopy({ get value() { return changing(); }, onCopied: confirmed.set });
  const finished = signal(false);
  const contrast = signal(false);
  const theme = createThemeEnvironment(() => ({
    appearance: contrast() ? "highContrast" : "light", motion: "reduced", density: "standard",
  }));
  const count = signal(0);
  const liked = signal(false);
  const clicks = signal(0);
  const custom = useLike({
    count: 4,
    async onChange() {
      clicks.set(clicks() + 1);
      await new Promise(resolve => setTimeout(resolve, 80));
    },
  });
  return (
    <ThemeProvider value={theme} components={{ Button: { class: "rounded-xl" } }}>
      <View style={{ gap: 5 }}>
        <Button label="Contrast" onPress={() => contrast.set(!contrast())} />
        <LikeButton testID="outside" count={2} />
        <DesignProvider design={paper}>
          <LikeButton testID="inside" count={7} onChange={async () => {
            count.set(count() + 1);
            if (count() === 1) throw new Error("Rejected");
          }} failureLabel="Try again" />
          <FavoriteButton testID="control" selected={liked()} onChange={next => { if (count() > 1) liked.set(next); }} />
          <CopyButton testID="copy" value={value()} resetAfter={1500} onCopied={confirmed.set}
            labels={{ idle: "Copy", copied: "Copied", requested: "Requested", failed: "Failed" }} />
          <Button label="Request" onPress={() => value.set("request")} />
          <Button label="Change before completion" onPress={() => {
            void stale.copy().then(() => finished.set(true));
            changing.set("new");
          }} />
          <Text>{finished() ? "Finished-" + stale.status() : "Waiting"}</Text>
          <Button label="Ready" onPress={() => value.set("ready")} />
          <Text>{"Confirmed-" + confirmed()}</Text>
          <Button label="Double" onPress={() => { void custom.toggle(); void custom.toggle(); }} />
          <Text>{"Calls " + clicks() + " Total " + custom.count()}</Text>
          <ProgressRing value={123} segments={10} />
        </DesignProvider>
      </View>
    </ThemeProvider>
  );
}

mount(() => (
  <Window id="main">
    <PlatformServicesProvider services={services}>
      <Widgets />
    </PlatformServicesProvider>
  </Window>
));
