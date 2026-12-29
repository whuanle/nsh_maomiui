import { Inspector, PageHeader, StatusBadge, WorkbenchPage } from "../application/Workbench";
import { useLayoutWidth } from "../../framework/ui/layout/layout";
import { computed, effect, signal, Text, token, untracked, View } from "nsh";
import { Window } from "nsh/desktop";
import type { DataTableColumn, DataTableRef } from "nsh/base";
import type { createOrdersStore } from "../stores/ordersStore";
import { OrderEditorWindow } from "../application/OrderEditorWindow";
import { Button, DataTable, FilterBar, Pagination, SearchBox, Select, typography, useI18n, useTheme } from "../../framework";
import type { OrderFilter, OrderRow } from "../domain/Order";
import type { DesktopNotifications } from "../../framework/platform";

export interface OrdersPageProps {
  store: ReturnType<typeof createOrdersStore>;
  desktop?: DesktopNotifications;
}

export function OrdersPage(props: OrdersPageProps) {
  const i18n = useI18n();
  const theme = useTheme();
  const store = props.store.openPage();
  const panels = useLayoutWidth();
  const stacked = () => panels.width() < 560 + 12 + 260;
  let refreshFilter: OrderFilter | undefined;
  const refresh = () => {
    refreshFilter = store.filter();
    store.reload();
  };
  effect(() => {
    if (store.loading()) return;
    const failed = store.failed();
    const refreshed = refreshFilter === store.filter();
    refreshFilter = undefined;
    if (!failed && !refreshed) return;
    untracked(() => void props.desktop?.show({
      id: "workbench.orders",
      title: i18n.t(failed ? "orders.loadFailed" : "notifications.refreshed"),
      body: failed ? i18n.t("notifications.retryOrders") : i18n.t("notifications.orderCount", { count: store.total() }),
    }));
  });
  let table: DataTableRef | undefined;
  // On reload, reveal the selection. With no selection, reset only when the filter or page changes.
  let displayedFilter = store.filter();
  effect(() => {
    if (!store.rows().length) return;
    const filter = store.filter();
    const selected = untracked(store.selectedIndex);
    if (filter !== displayedFilter || selected >= 0) table?.scrollToRow(Math.max(0, selected), false);
    displayedFilter = filter;
  });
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
    <WorkbenchPage testID="orders-page">
      <PageHeader title={i18n.t("orders.title")} />
      <FilterBar
        resetLabel={i18n.t("common.reset")}
        onReset={store.resetFilters}
        resetTestID="orders-reset"
        actions={<Button label={i18n.t("common.refresh")} loading={store.loading()} onPress={refresh} testID="orders-refresh" />}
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
      <View onLayout={panels.onLayout} style={{ flexGrow: 1, flexDirection: stacked() ? "column" : "row", gap: 12 }}>
        <DataTable
          tableRef={(ref) => { table = ref; }}
          testID="orders-data-table"
          semanticRowKey={row => row[0]}
          accessibilityLabel={i18n.t("orders.title")}
          style={{ flex: 1, minHeight: theme.metrics.row.medium * 6, minWidth: 0 }}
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
        <Inspector testID="orders-inspector" width={stacked() ? "100%" : 260} title={i18n.t("orders.inspector")}>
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
            const selected = store.selectedIndex();
            if (selected >= 0) table?.scrollToRow(selected, false);
          }
        }}
      />
    </WorkbenchPage>
  );
}
