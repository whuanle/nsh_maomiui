import { mount, signal, Text, View } from "nsh";
import { Window } from "maomi-ui/platform";
import { Button, Combobox, Select, Switch, TextArea, TextField, ThemeProvider, createPresetTheme } from "maomi-ui";

const mode = signal<"light" | "dark" | "highContrast">("light");
const theme = createPresetTheme("macos", () => ({ appearance: mode(), motion: "reduced" }));
const items = [{ value: "auto", title: "Auto" }, { value: "hour", title: "Hourly" }];

function Controls() {
  return <View class="gap-3 p-5">
    {(["small", "medium", "large"] as const).map(size =>
      <View class="flex-row gap-3 items-center">
        <Button size={size} testID={"button-" + size} label="Apply" />
        <View class="w-36"><TextField size={size} testID={"field-" + size} type="search" /></View>
        <Select size={size} testID={"select-" + size} defaultValue="auto" items={items} />
        <Switch size={size} testID={"switch-" + size} />
      </View>)}
    <Combobox testID="combo" inputTestID="query" items={items} defaultValue="auto" cleanable clearButtonAccessibilityLabel="Clear" />
    <Combobox testID="custom" items={items} suffix={<Text>Custom</Text>} />
    <TextArea testID="notes" rows={3} />
    <Button testID="dark" label="Dark" appearance="secondary" onPress={() => mode.set("dark")} />
    <Button testID="contrast" label="High contrast" onPress={() => mode.set("highContrast")} />
  </View>;
}

mount(() => <Window id="main"><ThemeProvider value={theme}><Controls /></ThemeProvider></Window>);
