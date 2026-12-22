import { List, mount, signal, Text, View } from "nsh";
import { DataTable, SplitView, Tree, type DataTableColumn, type TreeItem } from "nsh/base";
import { Window } from "nsh/desktop";
import { ordersFixture } from "./data/orders.fixture";
import { ApplicationI18nProvider } from "../src/application/ApplicationI18n";
import { useI18n } from "../src/framework/i18n";

export function DataSurfacesCase() {
  const i18n = useI18n();
  const columnVisibility = signal<"automatic" | "all" | "doubleColumn" | "detailOnly">("automatic");
  const selectedTree = signal<string | null>("workspace/orders");
  const dataTableColumns: DataTableColumn[] = [
    { key: "id", title: i18n.t("orders.id"), width: 150, fixed: true },
    { key: "customer", title: i18n.t("orders.customer"), width: 180 },
    { key: "status", title: i18n.t("orders.status"), width: 110 },
    { key: "totalMinor", title: i18n.t("orders.total"), width: 120, align: "end" },
  ];
  const tableRows = ordersFixture.map((order) => [order.id, order.customer, i18n.t(`orders.status.${order.status}`), i18n.formatNumber(order.totalMinor / 100)]);
  const treeItems: TreeItem[] = [
    { id: "workspace", label: i18n.t("case.workspace"), children: [
      { id: "workspace/orders", label: i18n.t("nav.orders") },
      { id: "workspace/overview", label: i18n.t("nav.overview") },
    ] },
    { id: "settings", label: i18n.t("nav.settings"), children: [
      { id: "settings/account", label: i18n.t("settings.account") },
    ] },
  ];

  return (
    <SplitView
      testID="data-surfaces-case"
      style={{ flex: 1 }}
      columnVisibility={columnVisibility()}
      onColumnVisibilityChange={({ columnVisibility: next }) => columnVisibility.set(next)}
      sidebar={
        <View style={{ flex: 1, padding: 8 }}>
          <Text style={{ marginBottom: 8, fontWeight: "600" }}>{i18n.t("nav.primary")}</Text>
          <Tree
            items={treeItems}
            defaultExpanded={["workspace"]}
            selected={selectedTree()}
            onSelectedChange={({ selected }) => selectedTree.set(selected)}
            accessibilityLabel={i18n.t("case.navigation")}
          />
        </View>
      }
      content={
        <View style={{ flex: 1, padding: 12, gap: 12 }}>
          <Text style={{ fontSize: 18, fontWeight: "600" }}>{i18n.t("case.dataSurfaces")}</Text>
          <DataTable
            testID="orders-table"
            style={{ flex: 1, minHeight: 240 }}
            columns={dataTableColumns}
            data={tableRows}
            rowCount={tableRows.length}
            rowHeight={32}
            rowSelectable
          />
          <List
            testID="recent-orders"
            each={ordersFixture}
            estimatedItemSize={44}
            style={{ height: 132 }}
          >
            {(order) => (
              <View style={{ height: 44, justifyContent: "center", borderBottomWidth: 1, paddingHorizontal: 8 }}>
                <Text>{`${order().id} · ${order().customer}`}</Text>
              </View>
            )}
          </List>
        </View>
      }
    />
  );
}

mount(() => (
  <Window id="main">
    <ApplicationI18nProvider locale="zh-CN">
      <DataSurfacesCase />
    </ApplicationI18nProvider>
  </Window>
));

