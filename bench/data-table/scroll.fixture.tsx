import { mount, signal, Text, View } from "nsh";
import { DataTable, type DataTableColumn } from "nsh/base";
import { Window } from "nsh/desktop";

export type BenchSize = 10_000 | 100_000 | 1_000_000;

export interface BenchConfig {
  rows: BenchSize;
}

export const benchColumns: DataTableColumn[] = [
  { key: "id", title: "ID", width: 100, fixed: true },
  { key: "name", title: "Name", width: 180 },
  { key: "status", title: "Status", width: 100 },
  { key: "value", title: "Value", width: 120, align: "end" },
];

export function buildBenchRows(count: BenchSize) {
  return Array.from({ length: count }, (_, index) => [
    index + 1,
    `Row ${index + 1}`,
    index % 4 === 0 ? "active" : "ready",
    ((index * 137) % 100000) / 100,
  ]);
}

export function DataTableScrollFixture(props: BenchConfig) {
  const rows = buildBenchRows(props.rows);
  const visible = signal({ start: 0, end: 0 });

  return (
    <View testID="data-table-scroll-bench" style={{ flex: 1, padding: 12, gap: 8 }}>
      <Text testID="bench-visible">{`Rows ${visible().start}-${visible().end} of ${props.rows}`}</Text>
      <DataTable
        testID="bench-table"
        style={{ flex: 1, minHeight: 400 }}
        columns={benchColumns}
        data={rows}
        dataStart={0}
        rowCount={props.rows}
        rowHeight={28}
        onVisibleRowsChange={({ range }) => visible.set(range)}
      />
    </View>
  );
}

mount(() => (
  <Window id="main">
    <DataTableScrollFixture rows={100_000} />
  </Window>
));

