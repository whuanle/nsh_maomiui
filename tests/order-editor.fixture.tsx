import { mount, platform, signal, Storage, Text, View } from "nsh";
import { Application, Window } from "nsh/desktop";
import { ApplicationI18nProvider } from "../src/workbench/application/ApplicationI18n";
import { OrderEditorWindow } from "../src/workbench/application/OrderEditorWindow";
import type { OrderRow } from "../src/workbench/domain/Order";
import { Button } from "../src/framework";

function Fixture() {
  const order = signal<OrderRow | null>(null);
  const result = signal("");
  let count = 0;
  const edit = (id: string) => order.set({
    id,
    customer: id === "A" ? "Alice" : "Bob",
    status: id === "A" ? "draft" : "paid",
    totalMinor: 100,
    currency: "CNY",
    updatedAt: "",
  });
  return (
    <View>
      <Button label="Open A" onPress={() => edit("A")} />
      <Button label="Open B" onPress={() => edit("B")} />
      <Text>{result()}</Text>
      <Text>{platform.os}</Text>
      <OrderEditorWindow open={!!order()} order={order()} onClose={(reason, saved) => {
        result.set(`${++count} ${reason} ${saved ? [saved.id, saved.customer, saved.status].join(" ") : "-"}`);
        void Storage.setItem("editor-close", result());
        order.set(null);
      }} />
    </View>
  );
}

// Leave the driver connected after the last window closes so it can verify teardown.
if (platform.os === "windows") Application.setQuitMode("explicit");
mount(() => <Window id="main"><ApplicationI18nProvider locale="zh-CN"><Fixture /></ApplicationI18nProvider></Window>);
