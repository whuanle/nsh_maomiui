import { mount, signal, Text, View } from "nsh";
import { Button } from "../src/framework";
import { createRouter, RouterView } from "../src/framework/app";

function Editor() {
  const attempts = signal(0);
  let approve: ((allow: boolean) => void) | undefined;
  const router = createRouter({
    routes: { list: "/", edit: "/edit" },
    initial: "/",
    beforeEach: ({ to }) => {
      if (to.name !== "list") return true;
      attempts.update(value => value + 1);
      return new Promise<boolean>(resolve => { approve = resolve; });
    },
  });
  router.push("/edit");
  return (
    <View>
      <Text>{"Attempts " + attempts()}</Text>
      <RouterView router={router} systemBack pages={{
        list: () => <Text>Order list</Text>,
        edit: () => <View>
          <Button label="Stay" onPress={() => approve?.(false)} />
          <Button label="Discard" onPress={() => approve?.(true)} />
        </View>,
      }} />
    </View>
  );
}

mount(() => <Editor />);
