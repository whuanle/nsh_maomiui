import { mount, signal, View } from "nsh";
import { Window } from "maomi-ui/platform";
import { Button, createPresetTheme, Dialog, Select, Switch, TextArea, TextField, ThemeProvider, type ThemeAppearance } from "maomi-ui";

const mode = signal<ThemeAppearance>("light");
const theme = createPresetTheme("material", () => ({ appearance: mode(), motion: "reduced" }));
const items = [{ value: "auto", title: "Automatic" }, { value: "manual", title: "Manual" }];

function Controls() {
  const dialog = signal(false);
  return <View class="flex-1 bg-background p-6 gap-4">
    <View class="flex-row gap-4 items-center">
      <Button testID="apply" label="Apply" onPress={() => dialog.set(true)} />
      <Button testID="tonal" appearance="secondary" label="Cancel" />
      <Switch testID="sync" accessibilityLabel="Sync" defaultChecked />
      <Select testID="select" defaultValue="auto" items={items} />
    </View>
    <View class="flex-row gap-4">
      <View class="flex-1"><TextField testID="name" label="Name" placeholder="Optional" /></View>
      <View class="flex-1"><TextField testID="address" label="Address" variant="outlined" /></View>
      <View class="flex-1"><TextField testID="invalid" label="Email" invalid defaultValue="Invalid" /></View>
    </View>
    <TextArea testID="notes" label="Notes" rows={3} />
    <View class="flex-row gap-4">
      <Button testID="dark" label="Dark" onPress={() => mode.set("dark")} />
      <Button testID="contrast" label="Contrast" onPress={() => mode.set("highContrast")} />
    </View>
    <Dialog testID="dialog" title="Apply changes?" open={dialog()} onOpenChange={dialog.set}
      onConfirm={() => {}} confirmLabel="Save" cancelLabel="Cancel" />
  </View>;
}

mount(() => <Window id="main"><ThemeProvider value={theme}><Controls /></ThemeProvider></Window>);
