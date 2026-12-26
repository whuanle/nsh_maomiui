import { signal, Text, token, View } from "nsh";
import { DataTable, type DataTableColumn } from "nsh/base";
import type { createOrdersStore } from "../stores/ordersStore";
import type { OrderEditorResult } from "../application/OrderEditorWindow";
import { OrderEditorWindow } from "../application/OrderEditorWindow";
import { dataTableStyles, typography, useTheme } from "../framework/theme";
import { useI18n } from "../framework/i18n";
import { Button, Select, TextField } from "../framework/controls";
import type { OrderFilter, OrderRow } from "../domain/Order";

export interface OrdersPageProps {
  store: ReturnType<typeof createOrdersStore>;
}

export function OrdersPage(props: OrdersPageProps) {
  const i18n = useI18n();
  const theme = useTheme();
  const editing = signal<OrderRow | null>(null);
  const editorResult = signal<OrderEditorResult | null>(null);

  const columns: DataTableColumn[] = [
    { key: "id", title: i18n.t("orders.id"), width: 150, fixed: true },
    { key: "customer", title: i18n.t("orders.customer"), width: 180 },
    { key: "status", title: i18n.t("orders.status"), width: 110 },
    { key: "totalMinor", title: i18n.t("orders.total"), width: 120, align: "end" },
  ];

  const statusItems = [
    { value: "all", title: i18n.t("orders.statusAll") },
    { value: "draft", title: i18n.t("orders.statusDraft") },
    { value: "processing", title: i18n.t("orders.statusProcessing") },
    { value: "paid", title: i18n.t("orders.statusPaid") },
    { value: "shipped", title: i18n.t("orders.statusShipped") },
    { value: "cancelled", title: i18n.t("orders.statusCancelled") },
  ];

  return (
    <View testID="orders-page" style={{ flex: 1, gap: 12, padding: theme.metrics.gutter, backgroundColor: theme.tokens.canvas }}>
      <Text style={{ ...typography.heading, fontWeight: "600", color: theme.tokens.text }}>{i18n.t("orders.title")}</Text>
      <View style={{ flexDirection: "row", alignItems: "flex-end", flexWrap: "wrap", gap: 8 }}>
        <TextField
          value={props.store.filter().query}
          onChange={props.store.setQuery}
          onSubmit={props.store.setQuery}
          placeholder={i18n.t("orders.searchPlaceholder")}
          label={i18n.t("orders.search")}
          testID="orders-search"
        />
        <Select
          value={props.store.filter().status}
          onChange={(value) => {
            if (value) props.store.setStatus(value as OrderFilter["status"]);
          }}
          items={statusItems}
          accessibilityLabel={i18n.t("orders.status")}
          testID="orders-status-filter"
        />
        <Button
          label={i18n.t("common.reset")}
          appearance="secondary"
          onPress={() => props.store.resetFilters()}
          testID="orders-reset"
        />
        <Button
          label={props.store.status() === "loading" ? i18n.t("common.loading") : i18n.t("common.refresh")}
          appearance="primary"
          loading={props.store.status() === "loading"}
          onPress={() => void props.store.reload()}
          testID="orders-refresh"
        />
      </View>
      <If when={props.store.status() === "failed"}>
        <Text style={{ color: token("destructive") }}>{props.store.error() ?? i18n.t("orders.loadFailed")}</Text>
      </If>
      <View style={{ flex: 1, flexDirection: "row", gap: 12 }}>
        <DataTable
          testID="orders-data-table"
          style={{ flex: 1, minHeight: 300 }}
          columns={columns}
          data={props.store.rows().map((row) => [row.id, row.customer, i18n.t(`orders.status.${row.status}`), i18n.formatNumber(row.totalMinor / 100)])}
          rowCount={props.store.rows().length}
          styles={dataTableStyles()}
          headerHeight={theme.metrics.row.medium}
          rowHeight={theme.metrics.row.medium}
          rowSelectable
          selection={props.store.selectedId() ? { row: props.store.rows().findIndex((row) => row.id === props.store.selectedId()) } : null}
          onSelectionChange={({ selection }) => {
            if (selection?.row != null) props.store.selectedId.set(props.store.rows()[selection.row]?.id ?? null);
          }}
          onRowActivate={({ row }) => {
            props.store.selectedId.set(props.store.rows()[row]?.id ?? null);
          }}
          onRowPress={({ row }) => {
            props.store.selectedId.set(props.store.rows()[row]?.id ?? null);
          }}
        />
        <View testID="orders-inspector" style={{ width: 260, gap: 8, padding: theme.metrics.panel, backgroundColor: theme.tokens.base, borderWidth: 1, borderRadius: 8, borderColor: token("border") }}>
          <Text style={{ ...typography.subtitle, fontWeight: "600", color: theme.tokens.text }}>{i18n.t("orders.inspector")}</Text>
          <If when={props.store.selected() !== null}>
            <Text style={{ ...typography.body, color: theme.tokens.text }}>{props.store.selected()?.id}</Text>
            <Text style={{ ...typography.body, color: theme.tokens.text }}>{props.store.selected()?.customer}</Text>
            <Text style={{ ...typography.body, color: theme.tokens.text }}>{props.store.selected() ? i18n.t(`orders.status.${props.store.selected()?.status}`) : ""}</Text>
            <Button
              label={i18n.t("orders.edit")}
              appearance="secondary"
              onPress={() => {
                const order = props.store.selected();
                if (order && !editing()) editing.set({ ...order });
              }}
              testID="orders-edit"
            />
          </If>
          <If when={props.store.selected() === null}>
            <Text style={{ ...typography.caption, color: token("muted-foreground") }}>{i18n.t("orders.selectHint")}</Text>
          </If>
        </View>
      </View>

      <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
        <Text style={{ ...typography.caption, color: token("muted-foreground") }}>
          {i18n.formatNumber(props.store.filter().page)}
        </Text>
        <View style={{ flexDirection: "row", gap: 8 }}>
          <Button label={i18n.t("pagination.previous")} appearance="secondary" disabled={props.store.filter().page <= 1} onPress={() => props.store.setPage(props.store.filter().page - 1)} />
          <Button label={i18n.t("pagination.next")} appearance="secondary" onPress={() => props.store.setPage(props.store.filter().page + 1)} />
        </View>
      </View>

      <If when={editorResult() !== null}>
        <Text testID="order-editor-result" style={{ ...typography.caption, color: token("primary") }}>
          {editorResult()?.id} · {editorResult()?.customer}
        </Text>
      </If>

      <OrderEditorWindow
        open={editing() !== null}
        order={editing()}
        onClose={(reason, result) => {
          editing.set(null);
          editorResult.set(result);
          if (result) {
            props.store.rows.update((rows) => rows.map((row) => row.id === result.id ? { ...row, customer: result.customer, status: result.status } : row));
          }
        }}
      />
    </View>
  );
}
