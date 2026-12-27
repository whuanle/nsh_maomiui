import { mount, signal, Text, View } from "nsh";
import { Window } from "nsh/desktop";
import {
  Accordion, BottomNavigation, Button, Command, Dialog, Link, Menu, Pagination, Table, Tabs, Toast,
} from "../src/framework";

function Playground() {
  const tab = signal("A");
  const compact = signal(false);
  const page = signal(2);
  const result = signal("Ready");
  const dialog = signal(false);
  const consent = signal(false);
  return (
    <View style={{ padding: 12, gap: 8 }}>
      <Tabs testID="tabs" value={tab()} onValueChange={tab.set} variant={compact() ? "line" : "solid"}
        color="purple" size={compact() ? "small" : "large"} block
        options={[{ key: "A", label: "Orders" }, { key: "B", label: "Archive" }]} />
      <BottomNavigation testID="nav" appearance="standard" color="purple" badgeColor="cyan"
        labelVisibility="selected" badgeLabelClass="font-bold" value={tab()} onValueChange={tab.set}
        items={[{ key: "A", label: "Open", icon: "orders" }, { key: "B", label: "Closed", icon: "inbox", badge: "3" }]} />
      <Accordion variant="filled" color="purple" size="small" labelClass="font-bold"
        options={[{ key: "info", title: "Details", content: <Text>Delivery info</Text> }]} />
      <Table variant="striped" color="green" size="small" testID="table"
        headerLabelClass="text-[#245611]" oddRowClass="bg-[#eeeeff]"
        columns={[{ key: "item", title: "Item" }, { key: "count", title: "Count" }]}
        rows={[{ id: "one", cells: ["Paper", 4] }, { id: "two", cells: ["Ink", 8] }]}
        renderCell={(row, column, index) => <Text>{String(row.cells[index]) + (column.key === "count" ? " pcs" : "")}</Text>} />
      <Pagination page={page()} onPageChange={page.set} pageCount={5} color="purple" nextLabel="Next"
        previousLabel="Previous" summaryClass="text-[#112288]" compact={compact()} size="small" />
      <View style={{ flexDirection: "row", gap: 10 }}>
        <Button label="Compact" onPress={() => compact.set(!compact())} />
        <Button label="Publish" onPress={() => dialog.set(true)} />
        <Menu trigger={<Button label="File" />} onSelect={result.set} shortcutClass="text-[#334455]"
          items={[{ id: "copied", label: "Copy", shortcut: "Ctrl+C" }]} />
        <Link label="Report" underline={false} color="purple" href="/report" onPress={result.set} />
      </View>
      <Command color="purple" size="small" items={[{ id: "deleted", label: "Delete" }]}
        searchPrefix={<Text>Find</Text>} footer={<Text>Enter to run</Text>} onSelect={result.set} />
      <Toast variant="solid" color="purple" title={result()} testID="status"
        classList={{ "bg-[#234567]": compact() }} actionLabel="Undo" actionLabelClass="underline" onAction={() => result.set("Undone")} />
      <Dialog title="Approve" open={dialog()} onOpenChange={dialog.set} size="small" animation="none"
        confirmLabel="Accept" confirmColor="purple" confirmDisabled={!consent()} onConfirm={() => result.set("Published")}>
        <Button label="Agree" onPress={() => consent.set(true)} />
      </Dialog>
    </View>
  );
}

mount(() => <Window id="main"><Playground /></Window>);
