// Drive with nsh test --target macos --headless --fps -v bench/plot-wall.tsx < bench/plot-steps.js
import { batch, cleanup, mount, signal, Text, token, View } from "nsh";
import { Window } from "maomi-ui/platform";
import { Button } from "maomi-ui";
import { createSampleBuffer, Line, Plot, quantile, type PlotSample } from "maomi-ui-plot";

function Wall(props: { count: number }) {
  const count = props.count;
  const buffers = Array.from({ length: count }, () => createSampleBuffer({ capacity: 8192 }));
  const rows = buffers.map(() => signal<PlotSample[]>([]));
  let index = 0;
  const latencies: number[] = [];
  let frame: number | undefined;
  let running = true;
  const draw = () => {
    if (frame !== undefined) return;
    const start = Date.now();
    batch(() => {
      for (let k = 0; k < count; k++) {
        const trace = buffers[k];
        for (let n = index; n < index + 250; n++) trace.push(n, Math.sin((n + k * 3) / 50));
        rows[k].set(trace.sample(200));
      }
      index += 250;
    });
    frame = requestAnimationFrame(() => {
      frame = undefined;
      if (running) latencies.push(Date.now() - start);
      if (latencies.length === 80) {
        console.log("Wall", count, "samples", index * count, "p95 ms", quantile(latencies, 0.95));
        latencies.length = 0;
      }
    });
  };
  const timer = setInterval(draw, 125);
  cleanup(() => {
    running = false;
    clearInterval(timer);
    if (frame !== undefined) cancelAnimationFrame(frame);
  });
  return (
    <View style={{ flex: 1, flexDirection: "row", flexWrap: "wrap" }}>
      {rows.map((data, i) => (
        <Plot summary={"Channel " + i} data={data()} x="time" y="value" xScale={{ type: "linear" }}
          interactive={false} style={{ width: "25%", height: count === 8 ? "50%" : "12.5%", borderWidth: 1, borderColor: token("border") }}>
          <Line curve="linear" class="stroke-chart-1" />
        </Plot>
      ))}
    </View>
  );
}

function History(props: { size: number }) {
  const start = Date.now();
  const ring = createSampleBuffer({ capacity: props.size });
  for (let i = 0; i < props.size; i++) ring.push(i, i === 7654 ? 2 : Math.sin(i / 100));
  const sampled = ring.sample(800);
  const load = Date.now() - start;
  const frame = requestAnimationFrame(() => console.log("History", props.size, "load ms", load, "to frame ms", Date.now() - start));
  cleanup(() => cancelAnimationFrame(frame));
  return <Plot summary="History" data={sampled} x="time" y="value" xScale={{ type: "linear" }} style={{ flex: 1 }}>
    <Line curve="linear" class="stroke-chart-1 stroke-2" />
  </Plot>;
}

mount(() => {
  const mode = signal(0);
  return <Window id="main">
    <View style={{ flex: 1, padding: 12, gap: 10 }}>
      <View style={{ flexDirection: "row", gap: 8 }}>
        {[10000, 100000, 1000000, 8, 32, 0].map(n =>
          <Button testID={"run-" + n} label={n ? String(n) : "Stop"} onPress={() => mode.set(n)} />)}
      </View>
      {() => mode() > 32 ? <History size={mode()} /> : mode() ? <Wall count={mode()} /> : <Text>Idle</Text>}
    </View>
  </Window>;
});
