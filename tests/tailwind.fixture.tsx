import { mount, signal } from "nsh";
import { Window } from "nsh/desktop";
import {
  Badge, Button, Dialog, Form, Select, Switch, Tabs, TextArea, TextField, ThemeProvider, Toggle, View, createThemeEnvironment,
} from "../src/framework";

function Example() {
  const changed = signal(false);
  const open = signal(false);
  const theme = createThemeEnvironment(() => ({
    appearance: changed() ? "dark" : "light", density: "standard", motion: "reduced",
  }));
  return (
    <ThemeProvider value={theme} class="p-4" classList={{ "px-8": changed() }}>
      <View class="gap-2">
        <Button label="Save" testID="save" appearance="secondary"
          class="h-[52px] rounded-xl bg-[#223344] hover:bg-[#445566] active:bg-[#667788]"
          classList={{ "bg-[#112233] h-[48px]": changed(), "bg-red-500": false }}
          labelClass={changed() ? "text-[#abcdef]!" : "text-[#778899] text-lg font-bold"} />
        <Button label="Change" onPress={() => changed.set(!changed())} />
        <Button label="Locked" testID="locked" disabled class="bg-red-500 disabled:bg-[#554433]" />
        <Badge testID="badge" label="Status" class="bg-[#337755]" labelClass="text-white" />
        <Form onSubmit={() => {}} class="bg-[#112200]" testID="form">
          {() => <>
            <TextField testID="name" label="Name" labelClass="text-[#987654]" class="bg-[#eeddaa]" />
            <TextArea testID="note" class="bg-[#bbccee] h-[60px]" />
            <Switch label="Enabled" labelClass="text-[#446688]" trackClass="bg-green-600" thumbClass="bg-white" />
            <Select items={[{ value: "a", title: "Apple" }]} value="a" labelClass="text-[#226699]" />
          </>}
        </Form>
        <Tabs testID="tabs" class="bg-[#654321]" labelClass="text-[#334455]" value="one"
          options={[{ key: "one", label: "First" }]} onValueChange={() => {}} />
        <Toggle label="Custom" testID="custom" disabled class="disabled:opacity-25" />
        <Toggle label="Default" testID="default" disabled />
        <Button label="Scheme" testID="scheme" class="bg-[#123456] dark:bg-[#654321]" />
        <Button label="Show" onPress={() => open.set(true)} />
        <Dialog testID="dialog" title="Confirm" titleClass="text-[#993311]" class="w-[300px] p-0 border-0 bg-[#ffeedd]"
          open={open()} onOpenChange={next => open.set(next)} />
      </View>
    </ThemeProvider>
  );
}

mount(() => <Window id="main"><Example /></Window>);
