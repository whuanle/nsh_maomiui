import { computed, signal } from "nsh";
import { Button, DataTable, SearchBox, Text, View, type DataTableProps } from "maomi-ui";
import { Page } from "./Page";
import { ShipDialog } from "./ShipDialog";

export interface Order {
  id: string;
  customer: string;
  shipped: boolean;
}

const columns: DataTableProps["columns"] = [
  { key: "id", title: "订单号", width: 150 },
  { key: "customer", title: "客户", width: 200, grow: 1 },
  { key: "status", title: "状态", width: 140 },
];

export function OrdersPage(props: {
  orders: Order[];
  operator: string;
  onShip: (id: string) => void;
  beforeLeave: (release: () => void) => void;
}) {
  const query = signal("");
  const selected = signal<string | null>(null);
  const pending = signal<Order | null>(null);
  const visible = computed(() => {
    const term = query().trim().toLowerCase();
    return props.orders.filter(row => row.id.toLowerCase().includes(term) || row.customer.toLowerCase().includes(term));
  });
  const index = computed(() => visible().findIndex(row => row.id === selected()));
  // NSH 0.8.1 keeps keyboard handling on a selected table. Release the native
  // selection before changing rows or opening a dialog, while retaining the ID.
  let table: Parameters<NonNullable<DataTableProps["tableRef"]>>[0];
  props.beforeLeave(() => table.blur());
  const release = () => {
    table.select(null);
    table.blur();
  };
  const filter = (value: string) => {
    if (selected()) release();
    query.set(value);
    selected.set(null);
  };
  const request = (row: Order | undefined) => {
    if (!row || row.shipped || !props.operator) return;
    release();
    pending.set(row);
  };

  return (
    <Page title="订单管理">
      <View style={{ flexDirection: "row", alignItems: "flex-end", gap: 12, flexWrap: "wrap" }}>
        <SearchBox label="订单号或客户" clearLabel="清空" query={query()} testID="query"
          onQueryChange={filter} />
        <Button label="发货" testID="ship" disabled={!props.operator || index() < 0 || visible()[index()]?.shipped}
          onPress={() => request(visible()[index()])} />
      </View>
      <Text class="text-foreground">{props.operator ? `当前经办人 · ${props.operator}` : "请先在设置中保存经办人"}</Text>
      <DataTable tableRef={ref => table = ref} columns={columns} accessibilityLabel="订单" testID="table"
        semanticRowKey={row => row[0]}
        rows={visible().map(row => [row.id, row.customer, row.shipped ? "已发货" : "待发货"])}
        empty={<Text class="text-foreground">没有匹配的订单</Text>}
        selection={index() < 0 ? null : { row: index() }}
        onSelectionChange={next => selected.set(next?.row == null ? null : visible()[next.row]?.id ?? null)}
        onActivate={row => request(visible()[row])} />
      <ShipDialog order={pending()} operator={props.operator} onShip={props.onShip} onClose={() => pending.set(null)} />
    </Page>
  );
}
