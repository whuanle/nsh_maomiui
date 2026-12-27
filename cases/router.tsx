import { Text, token, View } from "nsh";
import { Button, createRouter, RouterView, useI18n, useRouter } from "../src/framework";

const orderRoutes = { orders: "/orders", detail: "/orders/:id" };

function exampleCopy() {
  const i18n = useI18n();
  return (zh: string, en: string) => i18n.locale().startsWith("zh") ? zh : en;
}

function Orders() {
  const router = useRouter();
  const copy = exampleCopy();
  return (
    <View style={{ gap: 12 }}>
      <Text style={{ fontSize: 20, fontWeight: "600", color: token("foreground") }}>{copy("订单列表", "Orders")}</Text>
      {["1042", "1043"].map(id => (
        <Button label={copy("查看订单 ", "Open order ") + id}
          onPress={() => router.push({ name: "detail", params: { id }, query: { tab: "summary" } })} />
      ))}
    </View>
  );
}

function Detail(props: { id: string; tab: string }) {
  const router = useRouter();
  const copy = exampleCopy();
  const shipping = props.tab === "shipping";
  return (
    <View style={{ gap: 12 }}>
      <Text style={{ fontSize: 20, fontWeight: "600", color: token("foreground") }}>{copy("订单 ", "Order ") + props.id}</Text>
      <Text style={{ color: token("foreground") }}>{shipping ? copy("物流信息", "Shipping") : copy("订单摘要", "Summary")}</Text>
      <Button label={shipping ? copy("查看摘要", "View summary") : copy("查看物流", "View shipping")}
        onPress={() => router.replace(router.current().path + (shipping ? "?tab=summary" : "?tab=shipping"))} />
    </View>
  );
}

export function RouterExample() {
  const copy = exampleCopy();
  const router = createRouter({ routes: orderRoutes, initial: "/orders" });
  return (
    <View testID="router-example" style={{ padding: 16, gap: 16, borderRadius: 8, backgroundColor: token("card") }}>
      <View style={{ flexDirection: "row", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
        <Button label={copy("后退", "Back")} appearance="secondary" disabled={!router.canGoBack()} onPress={router.back} />
        <Button label={copy("前进", "Forward")} appearance="secondary" disabled={!router.canGoForward()} onPress={router.forward} />
        <Text style={{ color: token("foreground") }}>{router.current().fullPath}</Text>
      </View>
      <RouterView router={router} transition="slide" pages={{
        orders: () => <Orders />,
        detail: route => <Detail id={route.params.id} tab={route.query.tab} />,
      }} />
    </View>
  );
}
