import { cleanup, mount, signal, Text, View } from "nsh";
import { Window } from "nsh/desktop";
import { Button, ThemeProvider, createThemeEnvironment } from "maomi-ui";
import { MotionGroup, MotionSwitch, MotionView } from "maomi-ui-designs";

function Layers() {
  const reduced = signal(false);
  const theme = createThemeEnvironment(() => ({
    appearance: "light", density: "standard", motion: reduced() ? "reduced" : "normal",
  }));
  const page = signal("A");
  const rows = signal(["A", "B", "C"]);
  const open = signal(true);
  const sequential = signal(false);
  const scale = signal(1);
  const log = signal("");
  let mounts = 0;
  function Panel(props: { name: string }) {
    const name = props.name;
    const number = ++mounts;
    cleanup(() => log.set(log() + name));
    return <Text>{name + "-" + number}</Text>;
  }

  return (
    <ThemeProvider value={theme}>
      <View style={{ flex: 1 }}>
        {/* Schedule interruptions inside the app. Some hosts settle all animations between test steps. */}
        <Button label="Reverse" onPress={() => {
          scale.set(1.3);
          page.set("B");
          setTimeout(() => page.set("A"), 80);
        }} />
        <Button label="Supersede" onPress={() => {
          page.set("B");
          setTimeout(() => page.set("C"), 80);
          setTimeout(() => reduced.set(true), 160);
        }} />
        <Button label="Sequential" onPress={() => {
          sequential.set(true);
          page.set("B");
          setTimeout(() => page.set("C"), 80);
        }} />
        <Button label="Reinsert" onPress={() => {
          rows.set(["A", "C"]);
          setTimeout(() => rows.set(["C", "B", "A"]), 60);
        }} />
        <Button label="Hide" onPress={() => open.set(false)} />
        <Text>{"Disposed-" + log()}</Text>
        <MotionView appear={false} scale={scale()} preset="zoom" duration={500}>
          <MotionSwitch value={page()} mode={sequential() ? "out-in" : "sync"} appear={false} preset="fly" exitPreset="fade" duration={500}
            render={value => <Panel name={value} />} />
        </MotionView>
        <MotionGroup items={rows()} keyBy={item => item} appear={false} visible={open()}
          preset={{ translateY: 40, scale: 0.8 }} exitPreset="flipX" stagger={200} duration={150}
          render={item => <Panel name={item().toLowerCase()} />} />
      </View>
    </ThemeProvider>
  );
}

mount(() => <Window id="main"><Layers /></Window>);
