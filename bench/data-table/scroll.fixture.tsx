import { host, mount, signal, Text, View } from "nsh";
import { Window } from "nsh/desktop";
import { DataTableScrollFixture } from "./table";

mount(() => {
  const active = signal(true);
  const count = host.params.rows;
  const variant = host.params.variant === "framework" ? "framework" : "native";
  return (
    <Window id="main">
      <View style={{ flex: 1 }}>
        {() => active()
          ? <DataTableScrollFixture
              semantics={host.params.semantics === true}
              rows={count === 10_000 || count === 1_000_000 ? count : 100_000}
              variant={variant} close={() => active.set(false)} />
          : <Text>Unmounted</Text>}
      </View>
    </Window>
  );
});
