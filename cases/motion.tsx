import { signal, Text, token, View, type JSX } from "nsh";
import { Button, Select, Svg, Switch, useI18n, useLayoutMotion, useTheme } from "maomi-ui";
import { MotionGroup, MotionSwitch, MotionView, type MotionPreset } from "maomi-ui-designs";

const effects = {
  fly: "斜飞", fade: "淡入淡出", rise: "上浮", drop: "下落", slide: "侧滑", push: "横推", lift: "升降",
  zoom: "微缩放", pop: "弹出", shrink: "由大变小", tilt: "倾斜", flipX: "上下翻转", flipY: "左右翻转",
  spin: "旋入", none: "无动画",
} satisfies Record<MotionPreset, string>;

const trips = [
  { id: "1042", city: ["冰川", "Glacier"], code: "KEF", time: "06:40", ink: "#083b51", accent: "#5df0d6",
    art: `<circle cx="108" cy="72" r="54" fill="#9affed"/>
      <path d="M0 143L58 68L82 91L129 32L216 140V180H0" fill="#36bbca"/>
      <path d="M129 32L96 94L118 75L131 86L139 66L163 79Z" fill="#efffff"/>
      <path d="M0 170L66 104L97 138L166 84L216 135V180H0" fill="#197596"/>
      <path d="M0 172Q50 135 108 152T216 121V180H0" fill="#0e506b"/>` },
  { id: "1044", city: ["沙海", "Dunes"], code: "RAK", time: "13:20", ink: "#692a39", accent: "#ffc381",
    art: `<circle cx="112" cy="77" r="56" fill="#ffe398"/>
      <path d="M0 120Q122 119 175 53Q182 81 216 95V180H0" fill="#ffb165"/>
      <path d="M0 134Q143 129 175 53Q150 127 216 112V180H0" fill="#f47c50"/>
      <path d="M0 96Q83 148 216 155V180H0" fill="#ba4244"/>
      <path d="M0 164Q82 174 216 107V180H0" fill="#893142"/>` },
  { id: "1043", city: ["星环", "Orbit"], code: "LUN", time: "21:15", ink: "#2f245d", accent: "#d3b4ff",
    art: `<circle cx="108" cy="91" r="58" fill="#b69aff"/>
      <path d="M108 33A58 58 0 0 1 108 149Q176 95 108 33" fill="#906df1"/>
      <ellipse cx="108" cy="91" rx="98" ry="18" transform="rotate(-24 108 91)" fill="none" stroke="#ffcafb" stroke-width="6"/>
      <circle cx="35" cy="53" r="6" fill="#ffd5a6"/><circle cx="175" cy="133" r="10" fill="#8d76f1"/>` },
];

export function MotionExample(props: { footer?: (name: string) => JSX.Element } = {}) {
  const i18n = useI18n();
  const theme = useTheme();
  const zh = () => i18n.locale().startsWith("zh");
  const copy = (cn: string, en: string) => zh() ? cn : en;
  const visible = signal(true);
  const spring = signal(true);
  const large = signal(false);
  const grouped = signal(true);
  const page = signal(0);
  const reverse = signal(false);
  const preset = signal<MotionPreset>("fly");
  const sequential = () => preset() === "flipX" || preset() === "flipY" || preset() === "spin";
  const orders = signal(trips);
  const animateLayout = useLayoutMotion();
  function navigate(direction: number) {
    reverse.set(direction < 0);
    page.set((page() + direction + trips.length) % trips.length);
    visible.set(true);
  }
  function ticket(index: number) {
    const trip = trips[index];
    return (
      <View testID={"trip-" + trip.id} style={{ height: 170, borderRadius: 18, overflow: "hidden",
        backgroundColor: trip.ink, justifyContent: "space-between", padding: 17 }}>
        <Svg alt="" style={{ position: "absolute", right: -8, bottom: 0, height: 161, width: "54%" }}
          objectPosition="right bottom" fadeDuration={0}
          xml={`<svg xmlns="http://www.w3.org/2000/svg" width="216" height="180" viewBox="0 0 216 180">${trip.art}</svg>`} />
        <Text style={{ fontSize: 12, fontWeight: "700", color: trip.accent, letterSpacing: 2 }}>
          {"MAOMI   /   0" + (index + 1)}
        </Text>
        <View style={{ gap: 2 }}>
          <Text style={{ fontSize: 30, fontWeight: "700", color: "#ffffff" }}>{trip.city[zh() ? 0 : 1]}</Text>
          <Text style={{ fontSize: 13, fontWeight: "600", color: trip.accent }}>{trip.code + "     ·     " + trip.time}</Text>
        </View>
        <View style={{ flexDirection: "row", gap: 5 }}>
          {trips.map((item, i) => <View style={{ height: 4, width: index === i ? 24 : 8, borderRadius: 2,
            backgroundColor: index === i ? trip.accent : "#ffffff55" }} />)}
        </View>
      </View>
    );
  }
  return (
    <View testID="motion-example" style={{ padding: 14, gap: 12, backgroundColor: token("card"), borderRadius: 12 }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
        <View style={{ width: 184 }}>
          <Select testID="motion-preset" accessibilityLabel={copy("动效", "Effect")} value={preset()}
            items={(Object.keys(effects) as MotionPreset[]).map(value => ({ value, title: copy(effects[value], value) }))}
            onChange={value => { if (value) { preset.set(value); navigate(1); } }} />
        </View>
        <Switch testID="motion-spring" label={copy("弹簧", "Spring")} checked={spring() && theme.motion === "normal"} onChange={spring.set}
          disabled={theme.motion === "reduced"} />
      </View>
      <If when={theme.motion === "reduced"}>
        <Text style={{ color: token("muted-foreground"), fontSize: 13 }}>
          {copy("系统或主题已开启「减少动态效果」，切换将立即完成。",
            "Reduced motion is on in the system or theme. Changes are instant.")}
        </Text>
      </If>
      {/* @demo */}
      <View style={{ height: 224, justifyContent: "center", alignItems: "center", borderRadius: 16,
        overflow: "hidden", backgroundColor: "#101629" }}>
        <MotionView testID="motion-card" visible={visible()} preset={preset()} scale={large() ? 1.18 : 1}
          duration={480} exitDuration={330} spring={spring()} style={{ width: "80%", maxWidth: 400 }}>
          <MotionSwitch value={page()} preset={preset()} reverse={reverse()} render={ticket} appear={false}
            mode={sequential() ? "out-in" : "sync"} duration={sequential() ? 300 : 480}
            exitDuration={sequential() ? 240 : 340} spring={spring()} />
        </MotionView>
      </View>
      <View style={{ flexDirection: "row", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
        <Button testID="motion-prev" variant="outlined" label={copy("上一张", "Prev")} onPress={() => navigate(-1)} />
        <Button testID="motion-next" label={copy("下一张", "Next")} onPress={() => navigate(1)} />
        <Button testID="motion-scale" variant="filled" disabled={!visible()} onPress={() => large.set(!large())}
          label={large() ? copy("缩小", "Shrink") : copy("放大", "Enlarge")} />
        <Button testID="motion-toggle" variant="filled" onPress={() => visible.set(!visible())}
          label={visible() ? copy("退场", "Exit") : copy("入场", "Enter")} />
      </View>
      {props.footer?.("MotionView")}
      <View style={{ height: 1, backgroundColor: token("border") }} />
      {/* @demo */}
      <View style={{ flexDirection: "row", gap: 8, flexWrap: "wrap" }}>
        <Button testID="motion-group-toggle" size="small" variant="outlined" onPress={() => grouped.set(!grouped())}
          label={grouped() ? copy("依次退出", "Hide group") : copy("依次出场", "Show group")} />
        <Button testID="motion-sort" size="small" variant="outlined" label={copy("交换顺序", "Swap rows")}
          onPress={() => animateLayout(() => orders.set([...orders()].reverse()), spring() ? "spring" : "smooth")} />
      </View>
      <MotionGroup items={orders()} keyBy={trip => trip.id} visible={grouped()} stagger={105}
        preset="rise" exitPreset="drop" duration={320} spring={spring()} style={{ gap: 7, minHeight: 122 }}
        render={(trip, index) => (
          <View testID={"order-" + trip().id} style={{ flexDirection: "row", alignItems: "center", gap: 12,
            paddingHorizontal: 12, height: 36, backgroundColor: token("secondary"), borderRadius: 9 }}>
            <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: trip().ink }} />
            <Text style={{ color: token("foreground") }}>{index() + 1 + " · " + trip().id}</Text>
            <Text style={{ flex: 1, fontWeight: "600", color: token("foreground") }}>{trip().city[zh() ? 0 : 1]}</Text>
            <Text style={{ color: token("muted-foreground") }}>{trip().time}</Text>
          </View>
        )} />
      {props.footer?.("MotionGroup")}
    </View>
  );
}
