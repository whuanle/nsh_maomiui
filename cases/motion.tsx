import { signal, Text, token, View } from "nsh";
import { Button, MotionView, Skeleton, Switch, useI18n, useLayoutMotion, useTheme } from "../src/framework";

export function MotionExample() {
  const i18n = useI18n();
  const theme = useTheme();
  const copy = (zh: string, en: string) => i18n.locale().startsWith("zh") ? zh : en;
  const visible = signal(true);
  const spring = signal(true);
  const orders = signal(["1042", "1043"]);
  const animateLayout = useLayoutMotion();
  return (
    <View testID="motion-example" style={{ padding: 16, gap: 14, backgroundColor: token("card"), borderRadius: 12 }}>
      <View style={{ flexDirection: "row", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
        <Button testID="motion-toggle" onPress={() => visible.set(!visible())}
          label={visible() ? copy("收起摘要", "Hide summary") : copy("显示摘要", "Show summary")} />
        <Button testID="motion-sort" variant="outlined" label={copy("交换顺序", "Swap rows")}
          onPress={() => animateLayout(() => orders.set([...orders()].reverse()), spring() ? "spring" : "smooth")} />
        <Switch testID="motion-spring" label={copy("弹簧", "Spring")} checked={spring()} onChange={spring.set}
          disabled={theme.motion === "reduced"} />
      </View>
      <View style={{ height: 90 }}>
        <MotionView testID="motion-card" visible={visible()} preset="rise" spring={spring()}
          style={{ padding: 12, gap: 10, borderRadius: 8, backgroundColor: token("secondary") }}>
          <Text style={{ fontWeight: "600", color: token("foreground") }}>{copy("两笔订单待发货", "Two orders to ship")}</Text>
          <Skeleton animated count={2} shape="text" widths={[182, 120]} size={8} itemClass="bg-muted-foreground/30" />
        </MotionView>
      </View>
      <Each of={orders()} key={(id: string) => id}>
        {(id, index) => (
          <View style={{ flexDirection: "row", alignItems: "center", gap: 10, padding: 10,
            borderWidth: 1, borderColor: token("border"), borderRadius: 8 }}>
            <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: id() === "1042" ? "#2776dd" : "#119776" }} />
            <Text style={{ color: token("foreground") }}>{index() + 1 + " · " + id()}</Text>
          </View>
        )}
      </Each>
    </View>
  );
}
