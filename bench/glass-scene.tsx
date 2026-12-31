// Exercise the same data, gestures and layout on each material path.
import { cleanup, createAnimatedValue, List, signal, Text, View, type JSX } from "nsh";
import { Button, Dialog, Image } from "maomi-ui";
import { canMount, Window } from "maomi-ui/platform";
import { GlassSurface } from "maomi-ui-designs/glass";
import { canMountShader } from "maomi-ui-shader";
import { GlassLens } from "../cases/glass-lens";
import dawn from "../cases/media/vista-0.jpg";

export type Finish = "plain" | "frosted" | "lens" | "adaptive";
export type Scenario = "drag" | "cards" | "dialogs" | "list" | "windows";
const ink = { color: "#142039", fontSize: 15, fontWeight: "600" } as const;
const row = { flexDirection: "row", gap: 12, alignItems: "center" } as const;

function Surface(props: { finish: Finish; children?: JSX.Element }) {
  const style = { width: "100%", height: "100%", padding: 16, gap: 12 } as const;
  if (props.finish === "plain") return (
    <View style={{ ...style, borderWidth: 1, backgroundColor: "#ffffff", borderColor: "#dfe5ef", borderRadius: 24 }}>
      {props.children}
    </View>
  );
  return <GlassSurface material="frosted" settings={{ blur: 12, radius: 24, refraction: 36, dispersion: 3,
    tint: "#f0f5ff", fillOpacity: .58, saturation: 1.1 }} style={style}
    renderBackdrop={props.finish === "frosted" ? undefined
      : value => <GlassLens value={value} quality={props.finish === "adaptive" ? "adaptive" : "full"} />}>
    {props.children}
  </GlassSurface>;
}

function Cards(props: { count: number; tick: number }) {
  return <View style={{ flexDirection: "row", flexWrap: "wrap", flex: 1 }}>
    {Array.from({ length: props.count }, (_, i) => {
      const value = () => (i * 13 + props.tick * 7) % 101;
      return <View style={{ width: "25%", height: props.count === 16 ? "25%" : "50%", padding: 5 }}>
        <View style={{ flex: 1, gap: 8, padding: 12, justifyContent: "center", borderRadius: 14, backgroundColor: "#ffffffa0" }}>
          <Text style={ink}>Sensor {i + 1}</Text>
          <Text style={{ ...ink, fontSize: 24 }}>{value()}%</Text>
          <View style={{ height: 5, borderRadius: 2, backgroundColor: "#163e7322" }}>
            <View style={{ height: 5, borderRadius: 2, width: `${value()}%` as const, backgroundColor: "#185fb4" }} />
          </View>
        </View>
      </View>;
    })}
  </View>;
}

// Native compositing need not submit any frames to the NSH fps monitor.
// A one-shot callback on actual input also works on single-surface hosts.
function frameProbe() {
  const gaps: number[] = [];
  let queued: number | undefined;
  let sampling = false;
  cleanup(() => { if (queued !== undefined) cancelAnimationFrame(queued); });
  return {
    start() { sampling = true; },
    hit() {
      if (!sampling || queued !== undefined) return;
      const start = Date.now();
      queued = requestAnimationFrame(() => {
        gaps.push(Date.now() - start);
        queued = undefined;
      });
    },
    finish() {
      sampling = false;
      gaps.sort((a, b) => a - b);
      console.log("GLASS_RAF", gaps.length, gaps[Math.ceil(gaps.length / 2) - 1], gaps[Math.ceil(gaps.length * .95) - 1]);
    },
  };
}

type SceneProps = { finish: Finish; hit(): void };

function Draggable(props: SceneProps) {
  const x = createAnimatedValue(0);
  const y = createAnimatedValue(0);
  const point = signal({ x: 0, y: 0, count: 0 });
  return <View style={{ width: 396, height: 252, marginLeft: 84, marginTop: 80, transform: [
    { translateX: point().x }, { translateY: point().y }, { translateX: x }, { translateY: y },
  ] }}>
    <Surface finish={props.finish}>
      <View testID="bench-grip" style={{ height: 50, justifyContent: "center" }} pan={{ x, y }}
        onPanEnd={e => {
          x.set(0); y.set(0);
          if (!e.cancelled && Math.abs(e.translation.x) > 150) {
            props.hit();
            point.update(p => ({ x: p.x + e.translation.x, y: p.y + e.translation.y, count: p.count + 1 }));
          }
        }}>
        <Text testID={"drag-" + point().count} style={{ ...ink, fontSize: 22 }}>Mountain station</Text>
      </View>
      <Text style={ink}>East ridge · {point().count} moves</Text>
      <Text style={{ ...ink, fontSize: 44 }}>18.4 °C</Text>
      <Text style={ink}>Lake elevation 1,240 m</Text>
    </Surface>
  </View>;
}

function Layers(props: SceneProps) {
  const level = signal(0);
  function show(n: number) { props.hit(); level.set(n); }
  function pane(i: number) {
    return <Dialog testID={"layer-" + i} size={i === 1 ? "large" : "medium"} open={level() >= i}
      animation="fade" onCancel={() => show(i - 1)} class="bg-transparent border-transparent p-0">
      <View style={{ height: i === 1 ? 348 : 206 }}>
        <Surface finish={props.finish}>
          <Text style={{ ...ink, fontSize: 22 }}>{i === 1 ? "Sensor preview" : "Station details"}</Text>
          <Text style={ink}>East ridge · 18.4 °C</Text>
          <View style={{ flex: 1 }} />
          <View style={row}>
            <Button testID={"back-" + i} label="Back" appearance="secondary" onPress={() => show(i - 1)} />
            {i === 1 ? <Button testID="open-2" label="Details" onPress={() => show(2)} /> : null}
          </View>
        </Surface>
      </View>
    </Dialog>;
  }
  return <View style={{ alignSelf: "center", marginTop: 64 }}>
    <Button testID="open-1" label="Sensor preview" onPress={() => show(1)} />
    {pane(1)}{pane(2)}
  </View>;
}

function Readings(props: SceneProps) {
  const samples = Array.from({ length: 2000 }, (_, i) => i);
  const offset = signal(0);
  return <View style={{ flex: 1 }}>
    <Surface finish={props.finish}>
      <Text testID={offset() > 4000 ? "scrolled" : "origin"} style={ink}>2,000 readings · offset {offset()}</Text>
      <List testID="readings" each={samples} keyExtractor={n => String(n)} estimatedItemSize={42}
        onScroll={e => { props.hit(); offset.set(Math.floor(e.offset.y)); }} style={{ flex: 1 }}>
        {item => <View style={{ ...row, paddingHorizontal: 16, height: 42,
          backgroundColor: item() % 2 ? "#ffffff80" : "#ffffff34" }}>
          <Text style={{ ...ink, flex: 1 }}>Measurement {item() + 1}</Text>
          <Text style={ink}>{150 + item() % 60} m</Text>
        </View>}
      </List>
    </Surface>
  </View>;
}

export function GlassBench(props: { finish: Finish; scenario: Scenario }) {
  const selected = props.scenario;
  const optical = props.finish === "lens" || props.finish === "adaptive";
  const finish = optical && !canMountShader() ? "frosted" : props.finish;
  const tick = signal(0);
  const probe = frameProbe();
  let timer: number | undefined;
  const run = () => {
    if (timer !== undefined) return;
    tick.set(0);
    timer = setInterval(() => {
      probe.hit();
      tick.update(n => n + 1);
      if (tick() === 70) {
        clearInterval(timer);
        timer = undefined;
      }
    }, 80);
  };
  cleanup(() => { if (timer !== undefined) clearInterval(timer); });
  function board(id: string) {
    return <View style={{ flex: 1, gap: 18, padding: 28, backgroundColor: "#384465" }}>
      <Image src={dawn} alt="" fadeDuration={0} objectFit="cover"
        style={{ position: "absolute", left: 0, top: 0, width: "100%", height: "100%" }} />
      <View style={row}>
        <Text testID={id + "-" + finish} style={{ color: "#fff", fontSize: 20, fontWeight: "600" }}>
          {selected} · {finish}
        </Text>
        {id === "main" ? <View style={row}>
          <Button testID="arm" size="small" label="Start timing" onPress={probe.start} />
          <Button testID="report" size="small" label="Report" onPress={probe.finish} />
        </View> : null}
        {selected === "cards" || selected === "windows"
          ? <View style={row}>
              {id === "main" ? <Button testID="stream" label="Run" onPress={run} /> : null}
              <Text testID={id + "-tick-" + tick()} style={{ color: "#fff" }}>Sample {tick()}</Text>
            </View>
          : null}
      </View>
      {selected === "drag" ? <Draggable finish={finish} hit={probe.hit} /> : selected === "dialogs" ? <Layers finish={finish} hit={probe.hit} />
        : selected === "list" ? <Readings finish={finish} hit={probe.hit} />
        : <View style={{ flex: 1 }}><Surface finish={finish}><Cards count={selected === "windows" ? 8 : 16} tick={tick()} /></Surface></View>}
    </View>;
  }
  if (!canMount("Window")) return selected === "windows" ? <Text testID="unsupported">Single surface</Text> : board("main");
  return <Window id="main" title="Glass benchmark" defaultSize={{ width: 1024, height: 720 }}>
    {board("main")}
    {selected === "windows"
      ? <Window id="aux" title="Station 2" defaultSize={{ width: 760, height: 560 }}>{board("aux")}</Window> : null}
  </Window>;
}
