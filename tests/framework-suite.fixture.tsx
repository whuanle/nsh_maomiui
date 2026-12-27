import { mount, signal } from "nsh";
import { Window } from "nsh/desktop";
import {
  Button, Grid, GridItem, Text, TextField, ThemeProvider, View, createPresetTheme, defineStyledComponent,
  useStyleTrace, useDialog, OverlayProvider, MasterDetail, DataGrid, createLocalDataSource,
  type DataGridRef, type TailwindProps,
} from "../src/framework";

const Price = defineStyledComponent<TailwindProps & { price: number; labelClass?: string }>(
  "Price", ["labelClass"], props => <Text class={props.labelClass}>{String(props.price)}</Text>,
);

function Controls() {
  const dialog = useDialog();
  const answer = signal("none");
  const detail = signal(false);
  const trace = useStyleTrace("Button", { label: "Ask" });
  const data = createLocalDataSource({ key: "id", rows: [
    { id: 1, name: "Alice", city: "Rome" }, { id: 2, name: "Bob", city: "Paris" },
  ] });
  let grid: DataGridRef;
  return (
    <View class="gap-2">
      <Grid columns={[100, "1fr"]} rows={[36, 32]} gap={8} style={{ width: 400 }}>
        <GridItem testID="first"><Price price={109} /></GridItem>
        <GridItem testID="second"><Text>{trace().map(item => item.layer).join("/")}</Text></GridItem>
        <GridItem columnSpan={2} testID="both"><Text>Wide</Text></GridItem>
      </Grid>
      <MasterDetail testID="panels" style={{ width: 440, height: 42, flexGrow: 0 }}
        showDetail={detail()} master={<TextField testID="draft" />} detail={<Text>Detail</Text>} />
      <Button label="Swap" onPress={() => detail.set(!detail())} />
      <Button label="Ask" onPress={async () => {
        answer.set("pending");
        const confirmed = await dialog.confirm({ title: "Delete?", confirmLabel: "Delete", cancelLabel: "Keep" });
        answer.set(confirmed ? "Deleted" : "Kept");
      }} />
      <Text>{answer()}</Text>
      <Text>{"dialogs=" + dialog.count()}</Text>
      <DataGrid testID="grid" dataSource={data} gridRef={ref => { grid = ref; }} rowHeader={false}
        columns={[{ key: "name", width: 120 }, { key: "city", width: 120 }]}
        style={{ height: 150 }} editable={["name", "city"]}
        onEdit={changes => { answer.set(changes.map(cell => cell.field + "=" + cell.text).join(",")); }} />
      <Button label="Paste" onPress={() => { void grid.paste("Alex\tBoston"); }} />
      <Button label="Edit" onPress={() => { grid.edit(); }} />
    </View>
  );
}

mount(() => {
  const preset = signal<"macos" | "material">("macos");
  const theme = createPresetTheme(preset);
  return (
    <ThemeProvider name="App" value={theme}>
      <Window id="main"><OverlayProvider>
        <View class="gap-2">
          <Button label="Theme" onPress={() => preset.set("material")} />
          <ThemeProvider name="Page" components={{
            ...Price.styles(props => ({ labelClass: props.price > 99 ? "text-[#cc1122]" : "" })),
            Button: { class: "rounded-xl" },
          }} templates={{ Button: (_, content) => <View testID="custom-content">{content()}</View> }}>
            <Controls />
          </ThemeProvider>
        </View>
      </OverlayProvider></Window>
    </ThemeProvider>
  );
});
