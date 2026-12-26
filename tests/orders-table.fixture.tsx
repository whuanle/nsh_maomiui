import { mount, signal, Text, View } from "nsh";
import { Window } from "nsh/desktop";
import { Button, DataTable } from "../src/framework";

mount(() => {
  const row = signal<number | null>(null);
  const start = signal(0);
  const activations = signal(0);
  return (
    <Window id="main">
      <View style={{ flex: 1 }}>
        <DataTable
          columns={[{ key: "name", title: "Name" }]}
          dataStart={start()}
          rows={[["Alpha"], ["Beta"], ["Gamma"]]}
          selection={row() === null ? null : { row: row() }}
          defaultSelection={{ row: 1 }}
          onSelectionChange={(next) => row.set(next?.row ?? null)}
          onActivate={() => activations.update((count) => count + 1)}
        />
        <Button label="offset" onPress={() => start.set(2)} />
        <Text>{`selected ${row() ?? "none"}`}</Text>
        <Text>{`activations ${activations()}`}</Text>
      </View>
    </Window>
  );
});
