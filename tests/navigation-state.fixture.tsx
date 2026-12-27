import { cleanup, effect, mount, platform, signal, Text, View } from "nsh";
import { Window } from "nsh/desktop";
import { Button, TextField } from "../src/framework/ui/controls/controls";
import { usePageActive } from "../src/framework/foundation/page-active";
import { createRouter, RouterView, useRouter } from "../src/framework/router";
import { useRouterHost, useRouterPersistence } from "../src/framework/router-host";

function Shell() {
  const router = createRouter({ routes: { list: "/", order: "/order/:id", other: "/other" }, initial: "/" });
  const host = useRouterHost(router, { schemes: ["maomi"], web: "hash" });
  const saved = useRouterPersistence(router, "sample-history", { debounce: 10 });
  const removed = signal(0);
  const foreground = signal("");
  let layouts = 0;
  const ttl = signal(50000);
  function Draft(props: { id: string }) {
    const active = usePageActive();
    effect(() => { if (active()) foreground.set(props.id); });
    cleanup(() => removed.update(count => count + 1));
    return (
      <View>
        <Text>{"Draft " + props.id}</Text>
        <TextField testID={"draft-" + props.id} label={"Note " + props.id} />
      </View>
    );
  }
  return (
    <View>
      <Text>{platform.os}</Text>
      <Text>{saved.ready() ? "Ready" : "Restoring"}</Text>
      <Text>{router.current().fullPath + " · " + foreground() + " · removed " + removed()}</Text>
      <Button label="List" onPress={() => router.push("/")} />
      <Button label="First" onPress={() => host.open("maomi://order/1")} />
      <Button label="Second" onPress={() => router.push("/order/2")} />
      <Button label="Back" onPress={() => router.back()} />
      <Button label="Forward" onPress={() => router.forward()} />
      <Button label="Clear" onPress={() => router.clearCache("list")} />
      <Button label="Expire" onPress={() => ttl.set(0)} />
      <RouterView router={router} systemBack transition="auto" keepAlive={{ max: 1, ttl: ttl() }}
        layout={props => {
          const count = ++layouts;
          const parent = useRouter();
          return <View>
            <Text>{"Layout " + count + " · " + parent.current().name}</Text>
            {props.children}
          </View>;
        }}
        pages={{
          list: () => <Draft id="list" />,
          order: route => <Draft id={route.params.id} />,
          other: () => <Text>Other</Text>,
        }} />
    </View>
  );
}

mount(() => <Window id="main"><Shell /></Window>);
