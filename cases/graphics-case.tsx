import { mount, platform, signal, Text, token, View } from "nsh";
import { Button, Toggle, typography } from "../src/framework";
import { Canvas, PlatformGate, Window } from "../src/framework/platform";
import { canMountShader, Shader } from "../src/extensions/shader";

const colors = ["#101f46", "#225bb0", "#17bfb6", "#ffda68", "#eb5139"];
// Both renderers use a normalized 2:1 field, independent of the physical window.
const source = `
struct Uniforms { center: f32, radius: f32, cold: vec4f, blue: vec4f, teal: vec4f, gold: vec4f, hot: vec4f }
fn peak(uv: vec2f, center: vec2f, radius: f32) -> f32 {
  let d = (uv - center) * vec2f(1.0, 0.5) / radius;
  return exp(-dot(d, d));
}
fn shade(uv: vec2f) -> vec4f {
  let main = peak(uv, vec2f(uniforms.center, 0.44), uniforms.radius);
  let secondary = peak(uv, vec2f(1.0 - uniforms.center, 0.69), 0.16);
  let heat = min(1.0, main + 0.66 * secondary);
  var color = mix(uniforms.cold, uniforms.blue, min(heat * 4.0, 1.0));
  color = mix(color, uniforms.teal, clamp(heat * 4.0 - 1.0, 0.0, 1.0));
  color = mix(color, uniforms.gold, clamp(heat * 4.0 - 2.0, 0.0, 1.0));
  color = mix(color, uniforms.hot, clamp(heat * 4.0 - 3.0, 0.0, 1.0));
  let band = heat * 10.0;
  let contour = 1.0 - smoothstep(0.0, max(0.01, fwidth(band)), abs(fract(band + 0.5) - 0.5));
  let line = select(0.0, contour, heat > 0.05 && heat < 0.95);
  return vec4f(mix(color.rgb, vec3f(1.0), 0.38 * line), 1.0);
}`;

// Cache the sampled ramp so a redraw performs no color parsing per cell.
const ramp = Array.from({ length: 101 }, (_, index) => {
  const stop = Math.min(3, Math.floor(index / 25));
  const t = index / 25 - stop;
  return "#" + [1, 3, 5].map(channel => {
    const a = parseInt(colors[stop].slice(channel, channel + 2), 16);
    const b = parseInt(colors[stop + 1].slice(channel, channel + 2), 16);
    return Math.round(a + (b - a) * t).toString(16).padStart(2, "0");
  }).join("");
});

function peak(x: number, y: number, radius: number) {
  return Math.exp(-(x * x + y * y * 0.25) / (radius * radius));
}

function HeatMap() {
  const right = signal(false);
  const wide = signal(false);
  const canvasOnly = signal(false);
  // NSH 0.8.1's Web test host advertised Shader but rendered an empty surface.
  const switchable = () => platform.os !== "web" && canMountShader();
  const center = () => right() ? 0.7 : 0.3;
  const radius = () => wide() ? 35 : 20;
  const summary = () => "主热源在" + (right() ? "右侧" : "左侧") + "，扩散半径 " + radius() + "%";
  const label = { ...typography.body, color: token("muted-foreground") };
  const row = { flexDirection: "row", alignItems: "center", gap: 8 } as const;
  const frame = { flex: 1, borderRadius: 8 };
  function SampledMap() {
    return (
      <View style={{ flex: 1, gap: 8 }}>
        <Text style={label}>Canvas · 网格采样</Text>
        <Canvas testID="heat-canvas" accessible role="image" accessibilityLabel={summary()} style={frame}
          draw={(cx, { width, height }) => {
            const columns = 48;
            const rows = 24;
            const mid = center();
            const spread = radius() / 100;
            for (let row = 0; row < rows; row++) {
              const y = (row + 0.5) / rows;
              for (let col = 0; col < columns; col++) {
                const x = (col + 0.5) / columns;
                const heat = peak(x - mid, y - 0.44, spread) + 0.66 * peak(x - (1 - mid), y - 0.69, 0.16);
                cx.fillStyle = ramp[Math.min(100, Math.round(heat * 100))];
                cx.fillRect(col * width / columns, row * height / rows, width / columns + 1, height / rows + 1);
              }
            }
          }} />
      </View>
    );
  }
  return (
    <View style={{ flex: 1, padding: 24, gap: 16, backgroundColor: token("background") }}>
      <View style={{ ...row, justifyContent: "space-between", flexWrap: "wrap" }}>
        <Text style={{ ...typography.heading, fontWeight: "600", color: token("foreground") }}>双热源分布</Text>
        <Text style={{ ...typography.subtitle, color: token("foreground") }}>{summary()}</Text>
      </View>
      <View style={{ ...row, flexWrap: "wrap" }}>
        <Toggle testID="move-source" label="主热源移至右侧" pressed={right()} onPressedChange={right.set} />
        <Toggle testID="widen" label="扩大半径" pressed={wide()} onPressedChange={wide.set} />
        <Toggle testID="canvas-only" label={platform.os === "web" ? "浏览器仅用 Canvas" : "仅用 Canvas"}
          pressed={!switchable() || canvasOnly()}
          disabled={!switchable()} onPressedChange={canvasOnly.set} />
        <Button testID="reset" label="重置热源" appearance="secondary" onPress={() => { right.set(false); wide.set(false); }} />
      </View>
      <View style={{ flex: 1, gap: 12, padding: 16, backgroundColor: token("card"), borderRadius: 12 }}>
        <PlatformGate feature={canMountShader} enabled={switchable() && !canvasOnly()}
          fallback={<PlatformGate feature="Canvas" render={() => <SampledMap />}
            fallback={<Text style={label}>{"图形不可用 · " + summary()}</Text>} />}
          render={() => (
            <View style={{ flex: 1, gap: 8 }}>
              <Text style={label}>Shader · 每 10% 一条等值线</Text>
              <Shader testID="heat-shader" accessible role="image" accessibilityLabel={summary()}
                source={source} paused style={frame}
                uniforms={{ center: center(), radius: radius() / 100, cold: colors[0], blue: colors[1],
                  teal: colors[2], gold: colors[3], hot: colors[4] }} />
            </View>
          )} />
        <View style={row}>
          <Text style={label}>相对强度</Text>
          <Text style={label}>0%</Text>
          <PlatformGate feature="Canvas" fallback={<Text style={label}>至</Text>}
            render={() => (
              <Canvas testID="heat-scale" style={{ flex: 1, height: 10 }}
                draw={(cx, { width, height }) => {
                  const gradient = cx.createLinearGradient(0, 0, width, 0);
                  colors.forEach((color, i) => gradient.addColorStop(i / 4, color));
                  cx.fillStyle = gradient;
                  cx.fillRect(0, 0, width, height);
                }} />
            )} />
          <Text style={label}>100%</Text>
        </View>
      </View>
    </View>
  );
}

mount(() => <Window id="main" title="双热源分布" defaultSize={{ width: 900, height: 560 }}><HeatMap /></Window>);
