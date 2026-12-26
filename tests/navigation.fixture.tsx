import { mount, signal, Text, View } from "nsh";
import { Accordion, Button, Tabs, Toolbar } from "../src/framework";

mount(() => {
  const active = signal("one");
  const reject = signal(false);
  const locked = signal(true);
  const action = signal("-");
  const sections = signal<readonly string[]>([]);
  return (
    <View style={{ gap: 12, padding: 16 }}>
      <Tabs accessibilityLabel="Views" value={active()} disabledKeys={locked() ? ["two"] : []}
        options={[{ key: "one", label: "One" }, { key: "two", label: "Two" }, { key: "three", label: "Three" }]}
        onValueChange={value => { if (!reject()) active.set(value); }}
        renderPanel={key => <Text>{"Panel " + key}</Text>} />
      <Toolbar accessibilityLabel="Actions" onAction={action.set} items={[
        { id: "cut", label: "Cut" }, { id: "copy", label: "Copy", disabled: true }, { id: "paste", label: "Paste" },
      ]} />
      <Text>{"Last " + action()}</Text>
      <Accordion multiple openKeys={sections()} onOpenChange={keys => { if (!reject()) sections.set(keys); }}
        options={[
          { key: "first", title: "First", content: <Text>First details</Text> },
          { key: "second", title: "Second", content: <Text>Second details</Text> },
          { key: "last", title: "Last", disabled: true, content: <Text>Last details</Text> },
        ]} />
      <Button label="Unlock" onPress={() => locked.set(false)} />
      <Button label="Reject" onPress={() => reject.set(true)} />
      <Button label="Clear" onPress={() => active.set("missing")} />
    </View>
  );
});
