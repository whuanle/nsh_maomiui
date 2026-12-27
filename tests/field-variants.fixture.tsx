import { mount, signal } from "nsh";
import { Window } from "nsh/desktop";
import {
  Button, Calendar, Checkbox, Combobox, DatePicker, FilterBar, Form, FormField, Inspector, NumberInput,
  RadioGroup, SearchBox, Select, Switch, Text, TextArea, TextField, ThemeProvider, TimeField, View,
  createThemeEnvironment,
} from "../src/framework";

function Fields() {
  const compact = signal(false);
  const theme = createThemeEnvironment(() => ({
    appearance: compact() ? "highContrast" : "light", density: "standard", motion: "reduced",
  }));
  const name = signal("");
  const result = signal("Waiting");
  const query = signal("blue");
  const qty = signal<number | null>(3);
  const options = [{ value: "a", title: "Apple" }, { value: "b", title: "Berry" }];
  return (
    <ThemeProvider value={theme}>
      <View class="p-4 gap-4 bg-card">
        <Button label="Change" onPress={() => compact.set(!compact())} />
        <View class="flex-row gap-4">
          <View class="gap-3 w-80">
            <Form validate={() => !!name()} disabled={compact()} onSubmit={() => result.set("Sent")}
              onInvalid={() => result.set("Missing")} children={({ submit, disabled }) => (
                <View class="gap-2">
                  <FormField label="Name" layout={compact() ? "horizontal" : "vertical"} required labelWidth={70}
                    requiredClass="text-[#991122]">
                    <TextField testID="name" value={name()} onChange={name.set} showCount maxLength={7}
                      variant={compact() ? "underlined" : "filled"} color="purple" size={compact() ? "small" : "large"}
                      countClass="text-[#778899]" />
                  </FormField>
                  <Button label="Send" disabled={disabled()} onPress={submit} />
                  <Text>{result()}</Text>
                </View>
              )} />
            <TextArea rows={2} color="cyan" variant="filled" testID="note" class="bg-[#113355]"
              errorMessage="Invalid input" errorClass="text-[#aa1122]" />
            <Checkbox label="Notify" testID="check" variant="solid" color="purple" size="large" defaultChecked />
            <RadioGroup orientation="horizontal" testID="choices" variant="filled" color="cyan" size="large"
              options={[{ value: "1", label: "Online" }, { value: "2", label: "Office" }]} defaultValue="1" />
            <Switch label="Sync" loading={compact()} testID="sync" size="large" color="green" />
            <SearchBox testID="search" query={query()} label="Find" clearLabel="Clear" onClear={() => result.set("Cleared")}
              onQueryChange={query.set} variant="filled" color="blue" size="small" clearLabelClass="font-bold" />
            <FilterBar orientation="vertical" color="cyan" size="small" resetLabel="Reset" onReset={() => query.set("reset")}
              resetLabelClass="text-[#314151]" />
          </View>
          <View class="gap-3 flex-1">
            <View class="flex-row gap-2">
              <Select testID="select" items={options} defaultValue="a" color="purple" variant="filled" size="large"
                searchable searchTestID="find" searchPlaceholder="Search" empty={<Text>Not found</Text>}
                cleanable clearButtonAccessibilityLabel="Clear fruit" />
              <Combobox testID="combo" inputTestID="edit" items={options} color="blue" variant="underlined"
                size="large" inputClass="bg-[#aa99bb]" footer={<Text>Catalog</Text>} />
            </View>
            <NumberInput testID="qty" value={qty()} onChange={qty.set} controlsRight suffix={<Text>{"Units " + qty()}</Text>}
              color="green" variant="filled" incrementButton={<Text>＋</Text>} decrementButton={<Text>−</Text>} />
            <TimeField testID="time" defaultValue="09:15" color="blue" variant="filled" size="small" />
            <DatePicker testID="date" defaultValue="2026-11-18" color="purple" variant="filled"
              formatValue={date => date.slice(5)} triggerLabelClass="text-[#224466]" />
            <Calendar numberOfMonths={2} defaultValue="2026-11-19" size="small" color="purple" variant="outlined"
              testID="month" />
            <Inspector title="Totals" color="blue" variant="filled" actionsClass="justify-end"
              actions={<Button label="Archive" onPress={() => result.set("Archived")} />} />
          </View>
        </View>
      </View>
    </ThemeProvider>
  );
}

mount(() => <Window id="main"><Fields /></Window>);
