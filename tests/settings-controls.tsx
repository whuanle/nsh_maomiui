import { mount, signal, Text, View } from "nsh";
import { Window } from "nsh/desktop";
import { Button, Combobox, Form, FormField, NumberInput, RadioGroup, Select } from "../src/framework";

mount(() => {
  const clear = signal(false);
  const disabled = signal(false);
  const request = signal("");
  const query = signal("");
  const committed = signal<number | null>(null);
  const seats = signal<number | null>(null);
  const error = signal("");
  const attempts = signal(0);
  const items = [{ value: "a", title: "Alpha" }, { value: "b", title: "Beta" }];
  const value = () => clear() ? null : "a";
  return (
    <Window id="main">
      <View style={{ padding: 24, gap: 12 }}>
        <Button label="clear" onPress={() => clear.set(true)} />
        <Button label="lock" onPress={() => disabled.set(true)} />
        <RadioGroup value={value()} defaultValue="a" disabled={disabled()}
          options={items.map(({ value }) => ({ value, label: "Radio " + value }))}
          onChange={(next) => request.set("radio " + next)} />
        <Select testID="select" items={items} value={value()} defaultValue="a" disabled={disabled()}
          placeholder="empty select" onChange={(next) => request.set("select " + next)} />
        <Combobox testID="combo" items={items} value={value()} defaultValue="a" disabled={disabled()}
          accessibilityLabel="Choose" query={query()} onQueryChange={query.set} onChange={(next) => request.set("combo " + next)} />
        <NumberInput testID="number" value={clear() ? null : 5} defaultValue={5} disabled={disabled()}
          accessibilityLabel="Seats" onChange={(next) => request.set("number " + next)} />
        <Form
          validate={() => {
            error.set(seats() === null ? "Required" : "");
            return !error();
          }}
          onSubmit={() => { attempts.update((n) => n + 1); }}
          children={({ submit }) => (
            <View style={{ gap: 6 }}>
              <FormField label="Quantity" description="At most 8" errorMessage={error()} children={(field) => (
                <NumberInput {...field} testID="edit" max={8} value={seats()} onChange={seats.set} onChangeEnd={committed.set} />
              )} />
              <Button label="Submit" onPress={() => { void submit(); void submit(); }} />
              <Text>{`attempts ${attempts()}`}</Text>
            </View>
          )}
        />
        <Text>{request()}</Text>
        <Text>{`query [${query()}]`}</Text>
        <Text>{`committed [${committed()}]`}</Text>
      </View>
    </Window>
  );
});
