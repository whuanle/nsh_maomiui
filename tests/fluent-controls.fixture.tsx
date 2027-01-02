import { mount, signal, Text, View } from "nsh";
import { Window } from "maomi-ui/platform";
import { Button, Checkbox, Combobox, createPresetTheme, Dialog, Progress, RadioGroup, Select, Slider, Switch, Tabs,
  TextArea, TextField, ThemeProvider, type ThemeAppearance, type ThemeDensity } from "maomi-ui";

const mode = signal<ThemeAppearance>("light");
const density = signal<ThemeDensity>("standard");
const theme = createPresetTheme("fluent", () => ({ appearance: mode(), density: density(), motion: "reduced" }));
const items = [{ value: "auto", title: "Automatic" }, { value: "manual", title: "Manual" }];

function Controls() {
  const dialog = signal(false);
  const page = signal("general");
  return <View class="bg-background p-6 gap-4 flex-1">
    <Tabs testID="tabs" value={page()} onValueChange={page.set}
      options={[{ key: "general", label: "General" }, { key: "other", label: "Advanced" }]} />
    <View class="flex-row items-center gap-3">
      <Button testID="apply" label="Apply" onPress={() => dialog.set(true)} />
      <Button testID="cancel" appearance="secondary" label="Cancel" />
      <Button testID="reset" appearance="danger" label="Remove" />
      <Button testID="custom" label="Custom" class="rounded-[11px] bg-[#654321]" labelClass="text-[#ffffff]" />
      <Switch testID="sync" accessibilityLabel="Sync" defaultChecked />
      <Switch testID="off" label="Disabled" disabled />
    </View>
    <View class="flex-row gap-3">
      <View class="flex-1"><TextField testID="name" type="search" placeholder="Search" /></View>
      <Select testID="select" items={items} defaultValue="auto" />
      <Combobox testID="combo" class="flex-1" inputTestID="query" items={items} defaultValue="manual"
        cleanable clearButtonAccessibilityLabel="Clear" />
    </View>
    <View class="flex-row gap-3 items-center">
      <Checkbox testID="checked" label="Updates" defaultChecked />
      <Checkbox label="Alerts" />
      <RadioGroup orientation="horizontal" defaultValue="local"
        options={[{ value: "local", label: "Local" }, { value: "cloud", label: "Cloud" }]} />
    </View>
    <Slider testID="volume" defaultValue={42} />
    <Progress testID="progress" value={68} />
    <View class="flex-row gap-3">
      <View class="flex-1"><TextArea testID="notes" rows={3} placeholder="Notes" /></View>
      <View class="flex-1 gap-2">
        <TextField testID="invalid" invalid defaultValue="Invalid" />
        <TextField testID="underline" variant="underlined" defaultValue="Underlined" />
      </View>
    </View>
    <View class="flex-row gap-3">
      <Button testID="compact" label="Compact" appearance="secondary" onPress={() => density.set("compact")} />
      <Button testID="dark" label="Dark" appearance="secondary" onPress={() => mode.set("dark")} />
      <Button testID="contrast" label="Contrast" appearance="secondary" onPress={() => mode.set("highContrast")} />
      <Combobox testID="custom-combo" class="flex-1" items={items} suffix={<Text>Custom</Text>} />
    </View>
    <Dialog testID="dialog" title="Save changes?" description="Apply your settings to this workspace."
      open={dialog()} onOpenChange={dialog.set} onConfirm={() => {}} confirmLabel="Save" cancelLabel="Cancel" />
  </View>;
}
mount(() => <Window id="main"><ThemeProvider value={theme}><Controls /></ThemeProvider></Window>);
