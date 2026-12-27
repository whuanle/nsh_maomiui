import { mount, signal } from "nsh";
import {
  Button, Command, CommandScope, FocusScope, KeyboardAvoidingView, Menu, Switch, Text, TextField, ThemeProvider, Toolbar,
  View, defineCommand, useCommands, useFocusScope, useKeyboard,
} from "../src/framework";
import { Window } from "../src/framework/platform";

function Editor() {
  const commands = useCommands();
  const focus = useFocusScope();
  const keyboard = useKeyboard();
  const pop = signal(false);
  const moving = signal(true);
  const saveInner = defineCommand({ id: "inner", label: "Inside", shortcut: "mod+shift+k",
    execute: () => moving.set(!moving()) });
  return (
    <KeyboardAvoidingView>
      <Text>{"focus:" + (focus.current() ?? "-") + "/" + keyboard.height()}</Text>
      <TextField focusId="first" testID="first" focusOrder={1} returnKeyType="next"
        onSubmit={focus.next} submitBehavior="submit" />
      <Button label="Skip" disabled focusId="skip" focusOrder={2} />
      <Button focusId="opener" focusOrder={3} label="Show" onPress={() => pop.set(true)} />
      <If when={pop()}>
        <FocusScope autoFocus="inner" trapFocus restoreFocus>
          <TextField focusId="inner" testID="inner" />
          <Button label="Hide" focusId="hide" onPress={() => pop.set(false)} />
        </FocusScope>
      </If>
      <CommandScope commands={[saveInner]} whenFocused>
        <TextField focusId="second" focusOrder={4} testID="second" />
      </CommandScope>
      <Text>{moving() ? "Ready" : "Inner saved"}</Text>
      <Toolbar items={commands.toolbarItems()} onAction={commands.execute} testID="tools" />
      <Menu items={commands.menuItems()} onSelect={commands.execute} trigger={<Button label="Menu" testID="menu" />} />
      <Command items={commands.paletteItems()} onSelect={commands.execute} testID="palette" />
    </KeyboardAvoidingView>
  );
}

function App() {
  const count = signal(0);
  const save = defineCommand({
    id: "save", label: "Save", shortcut: "mod+shift+k",
    canExecute: () => count() < 4,
    execute: () => count.update(n => n + 1),
  });
  return (
    <Window id="main">
      <CommandScope commands={[save]}>
        <View class="gap-2 p-3">
          <Text>{"count:" + count()}</Text>
          <Button command={save} testID="save" />
          <FocusScope autoFocus="first" trapFocus>
            <Editor />
          </FocusScope>
          <ThemeProvider templates={{ Switch: props => <Text>{props.checked ? "On" : "Off"}</Text> }}>
            <Switch label="Notifications" testID="switch" />
          </ThemeProvider>
        </View>
      </CommandScope>
    </Window>
  );
}

mount(App);
