import { mount, signal, Text, View } from "nsh";
import { Window } from "nsh/desktop";
import { Button, createRouter, useRouterHost } from "../src/framework";

mount(() => {
  const router = createRouter({
    routes: { home: "/", order: "/orders/:id", admin: "/admin" },
    initial: "/",
    beforeEach: ({ to }) => to.params.id !== "blocked",
  });
  const links = useRouterHost(router, { schemes: ["store", "old-store"], linkRoutes: ["order"] });
  const order = { name: "order", params: { id: "A B" }, query: { tab: "a+b" } } as const;
  const address = links.href(order, "old-store");
  const result = signal("");
  async function visit(url: string) {
    const moved = await links.open(url);
    result.set((moved ? "Opened " : "Rejected ") + url);
  }
  return (
    <Window id="main">
      <View>
        <Text>{router.current().fullPath}</Text>
        <Text>{result()}</Text>
        <Text>{links.href("/admin") ?? "Private page"}</Text>
        <Text>{links.href(order, "unknown") ?? "Unknown scheme"}</Text>
        <Button label="Order" onPress={() => visit(address!)} />
        <Button label="Admin" onPress={() => visit("store://admin")} />
        <Button label="Guard" onPress={() => visit("store://orders/blocked")} />
      </View>
    </Window>
  );
});
