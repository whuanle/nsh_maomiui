import { Inspector, PageHeader, StatusBadge } from "../application/Workbench";
import { computed, signal, Text, token, View } from "nsh";
import { Window } from "nsh/desktop";
import type { DataTableColumn, DataTableRef } from "nsh/base";
import type { createOrdersStore } from "../stores/ordersStore";
import { OrderEditorWindow } from "../application/OrderEditorWindow";
import { Button, DataTable, FilterBar, Pagination, SearchBox, Select, typography, useI18n, useTheme } from "../framework";
import type { OrderFilter, OrderRow } from "../domain/Order";

export interface OrdersPageProps {
  store: ReturnType<typeof createOrdersStore>;
}

export function OrdersPage(props: OrdersPageProps) {
  const i18n = useI18n();
  const theme = useTheme();
  const store = props.store.openPage();
  let table: DataTableRef | undefined;
  const editing = signal<OrderRow | null>(null);
  const edit = (order: OrderRow | null) => {
    if (order && !editing()) editing.set({ ...order });
  };

  const columns = computed((): DataTableColumn[] => [
    { key: "id", title: i18n.t("orders.id"), width: 150, fixed: true, sortable: true },
    { key: "customer", title: i18n.t("orders.customer"), width: 180, grow: 1, sortable: true },
    { key: "status", title: i18n.t("orders.status"), width: 110, sortable: true },
    { key: "totalMinor", title: i18n.t("orders.total"), width: 120, align: "end", sortable: true },
  ]);
  const tableRows = computed(() => store.rows().map((row) => [
    row.id, row.customer, i18n.t(`orders.status.${row.status}`), i18n.formatNumber(row.totalMinor / 100),
  ]));
  const statusItems = computed(() => (["all", "draft", "processing", "paid", "shipped", "cancelled"] as const)
    .map((value) => ({ value, title: i18n.t(value === "all" ? "orders.statusAll" : `orders.status.${value}`) })));
  const summary = computed(() => {
    const { page, pageSize } = store.filter();
    const start = (page - 1) * pageSize;
    return store.total() ? `${start + 1}–${start + store.rows().length} / ${store.total()}` : "0 / 0";
  });

  return (
    <View testID="orders-page" style={{ flex: 1, gap: 12, padding: theme.metrics.gutter, backgroundColor: theme.tokens.canvas }}>
      <PageHeader title={i18n.t("orders.title")} />
      <FilterBar
        resetLabel={i18n.t("common.reset")}
        onReset={store.resetFilters}
        resetTestID="orders-reset"
        actions={<Button label={i18n.t("common.refresh")} loading={store.loading()} onPress={store.reload} testID="orders-refresh" />}
      >
        <SearchBox
          query={store.filter().query}
          onQueryChange={store.setQuery}
          onSubmit={store.setQuery}
          placeholder={i18n.t("orders.searchPlaceholder")}
          label={i18n.t("orders.search")}
          clearLabel={i18n.t("orders.clear")}
          testID="orders-search"
        />
        <Select<OrderFilter["status"]>
          value={store.filter().status}
          onChange={(value) => store.setStatus(value ?? "all")}
          items={statusItems()}
          accessibilityLabel={i18n.t("orders.status")}
          testID="orders-status-filter"
        />
      </FilterBar>
      <View style={{ flex: 1, flexDirection: "row", gap: 12 }}>
        <DataTable
          tableRef={(ref) => { table = ref; }}
          testID="orders-data-table"
          accessibilityLabel={i18n.t("orders.title")}
          style={{ flex: 1 }}
          columns={columns()}
          rows={tableRows()}
          loading={store.loading()}
          empty={
            <Text style={{ ...typography.body, color: store.failed() ? token("destructive") : theme.tokens.textSecondary }}>
              {i18n.t(store.failed() ? "orders.loadFailed" : "orders.empty")}
            </Text>
          }
          selection={store.selectedIndex() < 0 ? null : { row: store.selectedIndex() }}
          onSelectionChange={(selection) => store.select(selection?.row ?? null)}
          sortKey={store.filter().sort?.key}
          sortDirection={store.filter().sort?.direction}
          onSortChange={(key, direction) => {
            if (!direction) store.setSort(null);
            else if (key === "id" || key === "customer" || key === "status" || key === "totalMinor") {
              store.setSort({ key, direction });
            }
          }}
          onActivate={(row) => edit(store.rows()[row])}
        />
        <Inspector testID="orders-inspector" title={i18n.t("orders.inspector")}>
          <If when={store.selected() !== null}>
            <Text style={{ ...typography.body, color: theme.tokens.text }}>{store.selected()?.id}</Text>
            <Text style={{ ...typography.body, color: theme.tokens.text }}>{store.selected()?.customer}</Text>
            <StatusBadge label={i18n.t(`orders.status.${store.selected()?.status}`)} />
            <Button label={i18n.t("orders.edit")} appearance="secondary" onPress={() => edit(store.selected())} testID="orders-edit" />
          </If>
          <If when={store.selected() === null}>
            <Text style={{ ...typography.caption, color: theme.tokens.textSecondary }}>{i18n.t("orders.selectHint")}</Text>
          </If>
        </Inspector>
      </View>
      <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
        <Text style={{ ...typography.body, color: theme.tokens.textSecondary }}>
          {store.loading() || store.failed() ? "" : summary()}
        </Text>
        <Pagination
          testID="orders-pagination"
          page={store.filter().page}
          pageSize={store.filter().pageSize}
          pageCount={store.pageCount()}
          onPageChange={store.setPage}
          onPageSizeChange={store.setPageSize}
          loading={store.loading()}
          disabled={store.failed()}
          previousLabel={i18n.t("pagination.previous")}
          nextLabel={i18n.t("pagination.next")}
          accessibilityLabel={i18n.t("orders.pages")}
          pageSizeLabel={i18n.t("pagination.size")}
          formatPageSize={(size) => i18n.t("pagination.perPage", { size })}
        />
      </View>
      <OrderEditorWindow
        open={editing() !== null}
        order={editing()}
        onClose={(reason, result) => {
          editing.set(null);
          if (result) store.save(result);
          // Native panels and the table have separate keyboard focus.
          if (reason !== "parentClose" && reason !== "blur") {
            Window.get("main")?.focus();
            table?.focus();
          }
        }}
      />
    </View>
  );
}
