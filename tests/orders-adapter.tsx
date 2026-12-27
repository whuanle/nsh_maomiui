import { mount, signal, Text, View } from "nsh";
import { Window } from "nsh/desktop";
import { App } from "../src/App";
import { Button } from "../src/framework";
import { createMemoryOrdersRepository, type OrdersRepository } from "../src/workbench/stores/ordersStore";
import { ordersFixture } from "../cases/data/orders.fixture";

mount(() => {
  const memory = createMemoryOrdersRepository(ordersFixture);
  const aborts = signal(0);
  const state = signal("");
  let release!: () => void;
  let fail = true;
  const repository: OrdersRepository = {
    ...memory,
    async list(filter, abort) {
      if (fail) {
        fail = false;
        throw new Error("offline");
      }
      if (filter.query !== "old") return memory.list(filter, abort);
      // Deliberately resolve despite abort to exercise late-result protection.
      abort.addEventListener("abort", () => aborts.update((count) => count + 1));
      state.set("pending old");
      await new Promise<void>((resolve) => { release = resolve; });
      state.set("returned old");
      return { rows: [ordersFixture[0]], total: 1 };
    },
  };
  return (
    <Window id="main">
      <View style={{ flex: 1 }}>
        <Button label="release old" onPress={() => release()} />
        <Text>{state()}</Text>
        <Text>{`aborted ${aborts()}`}</Text>
        <App ordersRepository={repository} />
      </View>
    </Window>
  );
});
