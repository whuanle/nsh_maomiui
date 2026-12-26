import { List as NativeList, mount, platform, signal, Text, View, type JSX } from "nsh";
import {
  DataTable, ResizablePanel as NativePanel, ResizablePanelGroup as NativeGroup,
  SplitView as NativeSplit, Table as NativeTable, TableBody, TableCaption, TableCell, TableFooter,
  TableHead, TableHeader, TableRow, Tree as NativeTree, type ColumnVisibility, type DataTableColumn, type TreeItem,
} from "nsh/base";
import { Window } from "nsh/desktop";
import { ordersFixture } from "./data/orders.fixture";
import type { OrderRow } from "../src/domain/Order";
import { ApplicationI18nProvider } from "../src/application/ApplicationI18n";
import { Button, List, ResizablePanel, ResizablePanelGroup, SplitView, Table, Tree, useI18n } from "../src/framework";

function OrderLine(props: { order: OrderRow; index: number; mountNumber: () => number }) {
  // A serial assigned on construction, independent of both record ID and position.
  const instance = props.mountNumber();
  return (
    <View testID={`recent-${props.order.id}`} style={{ height: 40, flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 8 }}>
      <Text testID={`instance-${instance}`}>{`行实例 ${instance}`}</Text>
      <Text>{`${props.index + 1} · ${props.order.id} · ${props.order.customer}`}</Text>
    </View>
  );
}

function Summary(props: { native: boolean }) {
  const caption = "订单汇总";
  const footer = `共 ${ordersFixture.length} 笔`;
  const paid = ordersFixture.filter(row => row.status === "paid").length;
  if (props.native) return (
    <NativeTable testID="summary" accessibilityLabel={caption}>
      <TableCaption><Text>{caption}</Text></TableCaption>
      <TableHeader><TableRow>
        <TableHead style={{ flex: 1 }}><Text>状态</Text></TableHead>
        <TableHead style={{ flex: 1 }}><Text>数量</Text></TableHead>
      </TableRow></TableHeader>
      <TableBody><TableRow accessibilityLabel="已支付">
        <TableCell style={{ flex: 1 }}><Text>已支付</Text></TableCell>
        <TableCell style={{ flex: 1 }}><Text>{paid}</Text></TableCell>
      </TableRow></TableBody>
      <TableFooter><TableRow><TableCell><Text>{footer}</Text></TableCell></TableRow></TableFooter>
    </NativeTable>
  );
  return (
    <Table
      testID="summary" caption={caption} footer={footer}
      columns={[{ key: "status", title: "状态", rowHeader: true }, { key: "count", title: "数量", align: "end" }]}
      rows={[{ id: "paid", cells: ["已支付", paid] }]}
    />
  );
}

function OrderPanels(props: { native: boolean }) {
  const i18n = useI18n();
  const recent = signal(ordersFixture);
  let serial = 0;
  const mountNumber = () => ++serial;
  const byValue = signal(false);
  const renderCell = (order: () => OrderRow, index: () => number) => (
    <OrderLine order={order()} index={index()} mountNumber={mountNumber} />
  );
  const hidden = signal(false);
  const preset = signal<readonly number[]>();
  let toggle = () => hidden.update(value => !value);
  const columns: DataTableColumn[] = [
    { key: "id", title: i18n.t("orders.id"), width: 150, fixed: true },
    { key: "customer", title: i18n.t("orders.customer"), width: 180 },
    { key: "status", title: i18n.t("orders.status"), width: 110 },
    { key: "totalMinor", title: i18n.t("orders.total"), width: 120, align: "end" },
  ];
  const rows = ordersFixture.map(order => [order.id, order.customer, i18n.t(`orders.status.${order.status}`), i18n.formatNumber(order.totalMinor / 100)]);
  function refresh() {
    recent.set([ordersFixture[1], { ...ordersFixture[0], customer: "Northwind Pro" }, ...ordersFixture.slice(2)]);
  }
  const table = () => (
    <View testID="table-pane" style={{ flex: 1, padding: 8 }}>
      <DataTable
        testID="orders-table" style={{ flex: 1 }} columns={columns}
        data={rows} rowCount={rows.length} rowHeight={32} rowSelectable
      />
    </View>
  );
  const history = () => (
    <View testID="history-pane" style={{ flex: 1, padding: 8, gap: 8 }}>
      <Summary native={props.native} />
      {props.native ? (
        <NativeList
          testID="recent-orders" each={recent()} estimatedItemSize={40}
          keyExtractor={order => order.id} style={{ flex: 1 }}
        >
          {renderCell}
        </NativeList>
      ) : byValue() ? (
        <List
          testID="recent-orders" items={recent()} estimatedItemSize={40}
          getItemKey={order => order.id} style={{ flex: 1 }}
          renderItem={(order, index) => <OrderLine order={order} index={index} mountNumber={mountNumber} />}
        />
      ) : (
        <List
          testID="recent-orders" items={recent()} estimatedItemSize={40}
          getItemKey={order => order.id} style={{ flex: 1 }}
          renderCell={renderCell}
        />
      )}
    </View>
  );
  return (
    <View testID="orders-detail" style={{ flex: 1 }}>
      <View style={{ flexDirection: "row", gap: 8, padding: 8 }}>
        <Button testID="toggle-history" label="切换汇总" onPress={() => toggle()} />
        <Button testID="refresh-history" label="更新最近订单" onPress={refresh} />
        {!props.native ? <Button testID="preset" label="应用预设" onPress={() => preset.set([420, 220])} /> : null}
        {!props.native ? <Button testID="list-mode" label={byValue() ? "renderCell" : "renderItem"} onPress={() => byValue.update(value => !value)} /> : null}
      </View>
      {props.native ? (
        <NativeGroup axis="vertical" style={{ flex: 1 }} handleAccessibilityLabel="调整汇总高度">
          <NativePanel minSize={180}>{table()}</NativePanel>
          <NativePanel fixed size={260} minSize={200} maxSize={360} visible={!hidden()}>{history()}</NativePanel>
        </NativeGroup>
      ) : (
        <ResizablePanelGroup
          direction="vertical" persistKey="case.history" style={{ flex: 1 }}
          handleAccessibilityLabel="调整汇总高度" layout={preset()}
          groupRef={group => { toggle = () => group.toggle(1); }}
        >
          <ResizablePanel minSize={180}>{table()}</ResizablePanel>
          <ResizablePanel fixed defaultSize={260} minSize={200} maxSize={360}>{history()}</ResizablePanel>
        </ResizablePanelGroup>
      )}
    </View>
  );
}

function ControlledColumns() {
  const showCustomer = signal(true);
  const layout = signal<readonly number[]>([220, 200, 860]);
  const order = ordersFixture[0];
  return (
    <View style={{ flex: 1 }}>
      <View style={{ flexDirection: "row", padding: 8, gap: 12, alignItems: "center" }}>
        <Button testID="toggle-middle" label="切换客户栏" onPress={() => showCustomer.update(value => !value)} />
        <Text>首选宽度</Text>
        <Text>{layout().join(" / ")}</Text>
      </View>
      <ResizablePanelGroup layout={layout()} onLayoutChange={layout.set}
        style={{ flex: 1 }} handleAccessibilityLabel="调整订单分栏">
        <ResizablePanel fixed minSize={160} maxSize={300}>
          <View testID="order-left" style={{ flex: 1, padding: 12 }}><Text>{order.id}</Text></View>
        </ResizablePanel>
        <ResizablePanel fixed visible={showCustomer()}>
          <View testID="order-middle" style={{ flex: 1, padding: 12 }}><Text>{order.customer}</Text></View>
        </ResizablePanel>
        <ResizablePanel>
          <View testID="order-right" style={{ flex: 1, padding: 12 }}><Summary native={false} /></View>
        </ResizablePanel>
      </ResizablePanelGroup>
    </View>
  );
}

export function DataSurfacesCase() {
  const i18n = useI18n();
  const mode = signal<"native" | "framework" | "columns">("native");
  const native = () => mode() === "native";
  const visibility = signal<ColumnVisibility>("all");
  let split: { visibility(): ColumnVisibility; setVisibility(value: ColumnVisibility): void };
  const expanded = signal<readonly string[]>(["workspace"]);
  const selected = signal<string | null>("workspace/orders");
  const activations = signal(0);
  const treeItems: TreeItem[] = [
    { id: "workspace", label: i18n.t("case.workspace"), children: [
      { id: "workspace/orders", label: i18n.t("nav.orders") },
      { id: "workspace/overview", label: i18n.t("nav.overview") },
    ] },
    { id: "archive", label: "已归档", disabled: true },
    { id: "settings", label: i18n.t("nav.settings"), children: [
      { id: "settings/account", label: i18n.t("settings.account") },
    ] },
  ];
  const sidebar = (tree: JSX.Element) => (
    <View testID="sidebar" style={{ flex: 1, padding: 8, gap: 8 }}>
      <Text style={{ fontWeight: "600" }}>{i18n.t("nav.primary")}</Text>
      {tree}
      <Text>{`已打开 ${activations()} 次`}</Text>
      <Button testID="clear-selection" label="清空选择" onPress={() => selected.set(null)} />
    </View>
  );
  const toggle = () => {
    const current = native() ? visibility() : split.visibility();
    const next = current === "detailOnly" ? "all" : "detailOnly";
    if (native()) visibility.set(next);
    else split.setVisibility(next);
  };
  return (
    <View testID={`surfaces-${platform.os}`} style={{ flex: 1 }}>
      <View style={{ flexDirection: "row", alignItems: "center", padding: 8, gap: 8 }}>
        <Text style={{ fontSize: 18, fontWeight: "600" }}>{i18n.t("case.dataSurfaces")}</Text>
        <Button testID="native" label="NSH" selected={native()} onPress={() => mode.set("native")} />
        <Button testID="framework" label="Maomi" selected={mode() === "framework"} onPress={() => mode.set("framework")} />
        <Button testID="three-columns" label="三栏" selected={mode() === "columns"} onPress={() => mode.set("columns")} />
        {mode() !== "columns" ? <Button testID="toggle-sidebar" label="切换侧栏" onPress={toggle} /> : null}
      </View>
      {mode() === "columns" ? <ControlledColumns /> : native() ? (
        <NativeSplit
          testID="data-surfaces-case" style={{ flex: 1 }}
          columnVisibility={visibility()} onColumnVisibilityChange={event => visibility.set(event.columnVisibility)}
          sidebar={sidebar(
            <NativeTree
              testID="navigation" style={{ flex: 1 }} items={treeItems} itemStyle={{ height: 36 }}
              expanded={[...expanded()]} selected={selected()} accessibilityLabel={i18n.t("case.navigation")}
              onSelectedChange={event => selected.set(event.selected)}
              onExpandedChange={event => expanded.set(event.expanded)}
              onAction={() => activations.update(value => value + 1)}
            />
          )}
          detail={<OrderPanels native />}
        />
      ) : (
        <SplitView
          testID="framework-split" style={{ flex: 1 }} persistKey="case.orders"
          sidebarWidth={{ min: 180, ideal: 280, max: 400 }} detailMinWidth={420}
          handleAccessibilityLabel="调整侧栏宽度"
          splitRef={ref => { split = ref; }}
          sidebar={sidebar(
            <Tree
              testID="navigation" style={{ flex: 1 }} items={treeItems}
              expandedKeys={expanded()} selectedKey={selected()} defaultSelectedKey="settings"
              accessibilityLabel={i18n.t("case.navigation")}
              onSelectionChange={selected.set} onExpandedChange={expanded.set}
              onActivate={() => activations.update(value => value + 1)}
            />
          )}
          detail={<OrderPanels native={false} />}
        />
      )}
    </View>
  );
}

mount(() => (
  <Window id="main">
    <ApplicationI18nProvider locale="zh-CN">
      <DataSurfacesCase />
    </ApplicationI18nProvider>
  </Window>
));
