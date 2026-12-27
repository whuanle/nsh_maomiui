import { cleanup, mount, signal, Text, View } from "nsh";
import { Window } from "nsh/desktop";
import { Button, createRouter, MotionView, RouterView, ThemeProvider, createThemeEnvironment } from "../src/framework";

function Fixture() {
  const show = signal(true);
  const reduced = signal(false);
  const theme = createThemeEnvironment(() => ({
    appearance: "light", density: "standard", motion: reduced() ? "reduced" : "normal",
  }));
  const removed = signal(0);
  const blocked = signal(true);
  const attempts = signal(0);
  const router = createRouter({
    initial: "/", routes: { list: "/", detail: "/detail" },
    beforeEach: ({ action }) => {
      if (action !== "back") return true;
      attempts.set(attempts() + 1);
      return !blocked();
    },
  });
  function Child() {
    cleanup(() => removed.set(removed() + 1));
    return <Text>Panel content</Text>;
  }
  return (
    <ThemeProvider value={theme}>
      <View style={{ flex: 1 }}>
        <Button label="Reverse" onPress={() => {
          show.set(false);
          setTimeout(() => show.set(true), 60);
        }} />
        <Button label="Show" onPress={() => show.set(true)} />
        <Button label="Reduce" onPress={() => {
          show.set(false);
          setTimeout(() => reduced.set(true), 60);
        }} />
        <Text>{"Removed " + removed()}</Text>
        <MotionView preset="zoom" duration={900} appear={false} visible={show()}><Child /></MotionView>
        <RouterView class="flex-1" transition="auto" gestureEnabled router={router} pages={{
          list: () => <Button label="Open detail" onPress={() => router.push("/detail")} />,
          detail: () => (
            <View testID="detail-surface" style={{ flex: 1 }}>
              <Button label="Allow back" onPress={() => blocked.set(false)} />
              <Text>{"Attempts " + attempts()}</Text>
              <View testID="leading-edge" style={{ width: 16, height: 100 }} />
            </View>
          ),
        }} />
      </View>
    </ThemeProvider>
  );
}

mount(() => <Window id="main"><Fixture /></Window>);
