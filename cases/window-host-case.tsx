import { cleanup, mount, Scroll, signal, Text, token, View } from "nsh";
import { Button } from "../src/framework";
import { defineWindow, WindowHost, WindowManagerProvider } from "../src/framework/app";
import { WindowAdapter } from "../src/framework/platform";

function sensor(id: number) {
  return {
    id, name: ["客厅", "卧室", "阳台"][id - 1] ?? "监视器 " + id,
    compact: signal(id === 3), paused: signal(false), tick: signal(0),
  };
}

type Sensor = ReturnType<typeof sensor>;
const row = { flexDirection: "row", alignItems: "center", gap: 8 } as const;
const sample = (n: number) => 22 + 2 * Math.sin(n / 5) + Math.cos(n / 2);
const reading = (s: Sensor) => sample(s.tick() + s.id * 4).toFixed(1) + " °C";

const monitor = defineWindow<Sensor>({
  name: "temperature", multiple: true,
  options: { title: "温度监控", defaultSize: { width: 520, height: 340 } },
  preview(ctx) {
    const s = ctx.params;
    return (
      <View style={{ flex: 1, justifyContent: "center", gap: 8, padding: 16 }}>
        <Text style={{ fontSize: 26, color: token("foreground") }}>{reading(s)}</Text>
        <Text style={{ color: token("muted-foreground") }}>
          {ctx.detached ? "已独立打开，点击切换到该窗口" : ctx.canPopOut ? "点击打开独立窗口" : "上次采样"}
        </Text>
      </View>
    );
  },
  render(win) {
    const s = win.params;
    const timer = setInterval(() => { if (!s.paused()) s.tick.update(n => n + 1); }, 1000);
    cleanup(() => clearInterval(timer));
    return (
      <View style={{ flex: 1, padding: 16, gap: 12, backgroundColor: "#10293a" }}>
        <View style={row}>
          <Text style={{ color: "#b1d4e1", flex: 1 }}>{s.name + " · " + (s.paused() ? "已暂停" : "采样中")}</Text>
          <Text style={{ color: "#ffffff", fontSize: 22 }}>{reading(s)}</Text>
        </View>
        <View style={{ flex: 1, flexDirection: "row", alignItems: "flex-end", gap: 3 }}>
          {Array.from({ length: 24 }, (_, i) => (
            <View style={{ flex: 1, borderRadius: 2, backgroundColor: i === 23 ? "#fbd180" : "#50c7bf",
              height: ((sample(s.tick() + s.id * 4 + i - 23) - 18) * 13 + "%") as `${number}%` }} />
          ))}
        </View>
        <View style={row}>
          <Button label={s.paused() ? "继续" : "暂停"} testID={"pause-" + s.id} onPress={() => s.paused.set(!s.paused())} />
          <If when={win.canPopOut}>
            <Button label="独立打开" testID={"pop-" + s.id} onPress={() => { win.popOut(); }} />
          </If>
          <If when={win.mode === "native"}>
            <Button label="关闭窗口" onPress={() => { void win.close(); }} />
          </If>
        </View>
      </View>
    );
  },
});

function Dashboard() {
  const sensors = signal([sensor(1), sensor(2), sensor(3)]);
  let next = 4;
  return (
    <Scroll style={{ flex: 1, backgroundColor: token("background") }} contentStyle={{ padding: 18, gap: 16 }}>
      <View style={{ ...row, flexWrap: "wrap" }}>
        <Text style={{ fontSize: 22, fontWeight: "600", color: token("foreground") }}>家庭温度监控</Text>
        <Text style={{ color: token("muted-foreground") }}>模拟数据</Text>
        <Button label="添加监视器" onPress={() => sensors.update(list => [...list, sensor(next++)])} />
      </View>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 14 }}>
        <Each of={sensors()} key={(s: Sensor) => s.id}>{item => {
          const s = item();
          return (
            <View style={{ width: 310, maxWidth: "100%", backgroundColor: token("card"), borderWidth: 1,
              borderColor: token("border"), borderRadius: 10, overflow: "hidden" }}>
              <View style={{ ...row, padding: 10 }}>
                <Text style={{ flex: 1, color: token("foreground"), fontWeight: "600" }}>{s.name}</Text>
                <Button size="small" label={s.compact() ? "展开" : "缩略"} testID={"mode-" + s.id}
                  onPress={() => s.compact.set(!s.compact())} />
                <Button size="small" appearance="secondary" label="移除" testID={"remove-" + s.id}
                  onPress={() => sensors.update(list => list.filter(entry => entry !== s))} />
              </View>
              <WindowHost window={monitor} id={"sensor-" + s.id} params={s} openOnPress
                mode={s.compact() ? "preview" : "embedded"} style={{ height: s.compact() ? 112 : 210 }} />
            </View>
          );
        }}</Each>
      </View>
    </Scroll>
  );
}

mount(() => (
  <WindowManagerProvider>
    <WindowAdapter id="main" title="家庭温度监控" defaultSize={{ width: 1040, height: 680 }}>
      <Dashboard />
    </WindowAdapter>
  </WindowManagerProvider>
));
