import { batch, computed, pixelRatio, signal, Text, token, View } from "nsh";
import { DataTable as Native, type DataTableRange, type DataTableRef, type DataTableSelection } from "nsh/base";
import { DataTable } from "../../src/framework/ui/composites/composites";
import { createThemeEnvironment, dataTableStyles, ThemeProvider } from "../../src/framework/ui/design/theme";
import { buildData, columns, type BenchSize, type Variant } from "./data";

interface Config {
  semantics?: boolean;
  rows: BenchSize;
  variant: Variant;
  close: () => void;
}

export function DataTableScrollFixture(props: Config) {
  const t0 = performance.now();
  const data = buildData(props.rows);
  const indexMs = performance.now() - t0;
  let builds = 0;
  let buildMs = 0;
  const build = (start: number) => {
    const begin = performance.now();
    const chunk = { start, rows: data.rows(start) };
    buildMs += performance.now() - begin;
    builds++;
    return chunk;
  };
  const page = signal(build(0));
  const firstMs = buildMs;
  const visible = signal({ start: 0, end: 0, time: 0 });
  const onVisible = (range: DataTableRange) => {
    const time = Date.now();
    const start = data.windowStart(page().start, range);
    if (page().start !== start) page.set(build(start));
    visible.set({ ...range, time });
  };

  const selected = signal<number | null>(null);
  const direction = signal<"ascending" | "descending" | null>(null);
  const selection = computed(() => {
    direction(); // The full index changes only on sort.
    const id = selected();
    return id === null ? null : { row: data.rowOf(id) };
  });
  const select = (next: DataTableSelection | null) => {
    selected.set(next?.row == null ? null : data.idAt(next.row));
  };
  const activations = signal(0);
  const activate = () => activations.update(n => n + 1);
  const sortMs = signal(0);
  const sort = (next: "ascending" | "descending" | null) => {
    if (!next) return;
    const start = performance.now();
    data.sort(next === "ascending");
    sortMs.set(performance.now() - start);
    batch(() => {
      direction.set(next);
      page.set(build(page().start));
    });
  };

  const dark = signal(false);
  const environment = createThemeEnvironment(() => ({
    appearance: dark() ? "dark" : "light", density: "standard", motion: "normal",
  }));
  const pinned = signal(false);
  const cols = computed(() => columns(pinned()));
  let table!: DataTableRef;
  const capture = (ref: DataTableRef) => { table = ref; };
  const readout = signal("");
  let reads = 0;
  const inspect = async () => {
    const row = (await table.selection())?.row;
    const widths = await table.columnWidths();
    const dump = await table.dump(visible().start, visible().start + 1);
    readout.set(`Read ${++reads} ${row ?? "-"} ${dump.headers.join(",")} ${Math.round(widths[1])}`);
  };
  const action = (id: string, fn: () => void) => (
    <View testID={id} onPress={fn} style={{ width: 84, height: 28 }}><Text>{id}</Text></View>
  );
  return (
    <ThemeProvider value={environment}>
      <View style={{ flex: 1, padding: 12 }}>
        <View style={{ flexDirection: "row" }}>
          {action("last", () => table.scrollToRow(props.rows - 1, false))}
          {action("top", () => table.scrollToRow(0, false))}
          {action("pin", () => pinned.set(true))}
          {action("right", () => table.scrollToColumn("value", false))}
          {action("left", () => table.scrollToColumn("name", false))}
          {action("theme", () => dark.set(true))}
          {action("selected", () => table.scrollToRow(selection()?.row ?? 0, false))}
          {action("read", inspect)}
          {action("close", props.close)}
        </View>
        <Text>{`Rows ${visible().start}-${visible().end} of ${props.rows} ${visible().time} ${builds} ${buildMs.toFixed(3)}`}</Text>
        <Text>{`Data ${props.variant} ${indexMs.toFixed(3)} ${firstMs.toFixed(3)} ${pixelRatio()} ${token("foreground")} ${pinned()}`}</Text>
        <Text>{`Selected ${selected()} ${selection()?.row} ${activations()} ${direction()} ${sortMs().toFixed(3)}`}</Text>
        <Text>{readout() || "Read 0"}</Text>
        {props.variant === "native" ? (
          <Native ref={capture} testID="bench-table" style={{ height: 648 }}
            columns={cols()} data={page().rows} dataStart={page().start} rowCount={props.rows}
            headerHeight={36} rowHeight={28} styles={dataTableStyles()}
            onVisibleRowsChange={({ range }) => onVisible(range)}
            selection={selection()} onSelectionChange={({ selection }) => select(selection)}
            onRowActivate={activate} onDoublePress={({ target }) => { if (target.row != null) activate(); }}
            sort={direction() ? { key: "value", direction: direction()! } : null}
            onSortChange={({ sort: order }) => sort(order?.direction ?? null)}
          />
        ) : (
          <DataTable tableRef={capture} testID="bench-table" style={{ height: 648 }}
            semanticRowKey={props.semantics ? row => String(row[0]) : undefined}
            columns={cols()} rows={page().rows} dataStart={page().start} rowCount={props.rows}
            rowHeight={28} onVisibleRowsChange={onVisible}
            selection={selection()} onSelectionChange={select} onActivate={activate}
            sortKey={direction() ? "value" : undefined} sortDirection={direction() ?? undefined}
            onSortChange={(_, order) => sort(order)}
          />
        )}
      </View>
    </ThemeProvider>
  );
}
