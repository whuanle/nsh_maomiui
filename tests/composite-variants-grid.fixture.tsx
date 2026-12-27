import { mount, signal, View, Text } from "nsh";
import { Window } from "nsh/desktop";
import { List, DataTable, Button, Skeleton } from "../src/framework";

function Grid() {
  const rows = signal(["Alpha", "Beta", "Gamma"]);
  const position = signal("None");
  let count = 0;
  function Row(props: { label: string }) {
    const instance = ++count;
    return <Text testID={props.label}>{props.label + " " + instance}</Text>;
  }
  return (
    <View style={{ padding: 12, gap: 8 }}>
      <DataTable testID="grid" size="small" stripe color="purple" cellSelectable rowHeader={false}
        columns={[{ key: "name", title: "Name", width: 120 }, { key: "state", title: "State", width: 120 }]}
        classes={{ rowOdd: "bg-secondary", headerContent: "font-bold" }}
        cellClasses={[{ row: 0, column: 1, class: "text-destructive font-bold" }]}
        rows={rows().map(name => [name, "Active"])} style={{ height: 180 }}
        onSelectionChange={selection => position.set(String(selection?.row) + "," + String(selection?.column))} />
      <Text>{"Position " + position()}</Text>
      <List items={rows()} getItemKey={label => label} style={{ height: 160 }}
        header={<Text>Header</Text>} footer={<Text>Footer</Text>} separator={() => <Text>Divider</Text>}
        renderItem={label => <Row label={label} />} />
      <Button label="Change first" onPress={() => rows.set(["New", "Beta", "Gamma"])} />
      <Skeleton testID="loading" widths={["90%", "60%", "35%"]} color="purple"
        size={12} shape="text" class="gap-2" itemClass="h-[10px]" round />
    </View>
  );
}

mount(() => <Window id="main"><Grid /></Window>);
