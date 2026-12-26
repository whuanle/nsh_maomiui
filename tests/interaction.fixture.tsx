import { mount, signal, Text, View } from "nsh";
import { Window } from "nsh/desktop";
import {
  AvatarGroup, Button, Collapsible, Command, I18nProvider, ThemeProvider, createI18n, createThemeEnvironment,
} from "../src/framework";

function EnglishPanel() {
  const highlight = signal<string | null>("two");
  const selected = signal("none");
  const requests = signal<string[]>([]);
  const colors = signal([{ id: "red", label: "Red" }, { id: "blue", label: "Blue" }]);
  return (
    <View style={{ padding: 20, gap: 8 }}>
      <Command items={[{ id: "one", label: "One" }, { id: "two", label: "Two" }]}
        highlight={highlight()} onHighlightChange={highlight.set} onSelect={selected.set} />
      <Text>{"Result " + selected()}</Text>
      <Button label="First" onPress={() => highlight.set("one")} />
      <Collapsible trigger="Details" defaultOpen content={<Text>Details body</Text>} />
      <AvatarGroup items={[{ name: "Ada" }]} total={12} />
      <Command items={colors()}
        query="" searchAccessibilityLabel="Read-only query" onSelect={selected.set}
        onQueryChange={(next) => {
          if (next === "x") colors.set([{ id: "red", label: "Red" }, { id: "green", label: "Green" }]);
        }}
        onHighlightChange={(value) => requests.update((prior) => [...prior, value ?? "empty"])} />
      <Text>{"Moves " + requests().join(",")}</Text>
    </View>
  );
}

mount(() => {
  const theme = createThemeEnvironment(() => ({ appearance: "highContrast", motion: "reduced", density: "compact" }));
  return (
    <Window id="main">
      <ThemeProvider value={theme}>
        <I18nProvider value={createI18n({ locale: "en-US" })}><EnglishPanel /></I18nProvider>
      </ThemeProvider>
    </Window>
  );
});
