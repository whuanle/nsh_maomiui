// The real Gallery grid, driven at a fixed rate. Run node bench/desktop.mjs.
import { cleanup, effect, mount, Scroll, signal, Text, token, View } from "nsh";
import { Button, createThemeEnvironment, ThemeProvider, useTheme } from "maomi-ui";
import { DesktopGauge, desktopTools, useDesktopMotionActive } from "maomi-ui-designs/desktop";
import { Window } from "maomi-ui/platform";
import { DesktopMotionGrid, DesktopMotionTile, desktopEffects } from "../cases/desktop-motion";

function Workload(props: { count: number }) {
  const tick = signal(0);
  const items = Array.from({ length: Math.abs(props.count) }, (_, index) => ({
    id: String(index), example: desktopEffects[index % desktopEffects.length],
  }));
  const timer = setInterval(() => tick.update(n => n + 1), 700);
  cleanup(() => clearInterval(timer));
  // Negative count is the comparison run, with every cell mounted.
  if (props.count < 0) return (
    <View style={{ flexDirection: "row", flexWrap: "wrap" }}>
      {items.map(item => (
        <View style={{ width: "25%" }}>
          <DesktopMotionTile example={item.example} slow={false} playback={tick()} inView />
        </View>
      ))}
    </View>
  );
  return props.count === 1
    ? <DesktopGauge testID="gauge" label="Charge" variant="battery" value={tick() % 2 ? 0.88 : 0.24} duration={560} />
    : <DesktopMotionGrid entries={items} slow={false} playback={tick()} />;
}

function Dashboard() {
  const count = signal(0);
  const hits = signal(0);
  const active = useDesktopMotionActive();
  const theme = useTheme();
  effect(() => console.log("BENCH_THEME", theme.motion, active()));
  const frames = new Set<number>();
  let down = 0;
  function probe() {
    const start = Date.now();
    const press = down || start;
    down = 0;
    hits.update(n => n + 1);
    const frame = requestAnimationFrame(() => {
      console.log("BENCH_EVENT", press, start, Date.now());
      frames.delete(frame);
    });
    frames.add(frame);
  }
  cleanup(() => { for (const frame of frames) cancelAnimationFrame(frame); });
  return (
    <View style={{ flex: 1, backgroundColor: token("background") }}>
      <View style={{ padding: 8, flexDirection: "row", gap: 8, alignItems: "center" }}>
        {[1, 36, 720, 180, -180, 0].map(n => <Button testID={"bench-" + n} label={n ? String(n) : "Stop"} onPress={() => count.set(n)} />)}
        <View testID="bench-probe" role="button" accessibilityLabel="Probe" onPressDown={() => { down = Date.now(); }}
          onPress={probe} style={{ padding: 10, backgroundColor: token("muted") }}><Text>Probe</Text></View>
        <Text>Hits {hits()}</Text>
      </View>
      <Scroll testID="bench-list" style={{ flex: 1 }}>
        {() => count() ? <Workload count={count()} /> : <Text>Idle</Text>}
      </Scroll>
    </View>
  );
}

mount(() => {
  const theme = createThemeEnvironment(() => ({ appearance: "light", density: "compact", motion: "normal" }));
  return (
    <Window id="main" title="Desktop benchmark">
      <ThemeProvider value={theme} kits={[desktopTools]}><Dashboard /></ThemeProvider>
    </Window>
  );
});
