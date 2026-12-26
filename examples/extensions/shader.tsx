import { mount, platform } from "nsh";
import { Canvas, PlatformGate, Window } from "maomi-ui/platform";
import { canMountShader, Shader } from "maomi-ui-shader";

const gradient = `
fn shade(uv: vec2f) -> vec4f {
  return mix(vec4f(0.05, 0.15, 0.45, 1.0), vec4f(0.1, 0.85, 0.7, 1.0), uv.x);
}`;

// NSH 0.8.1's Web host may report support without drawing pixels.
function GradientCanvas() {
  return (
    <Canvas testID="gradient-canvas" accessible role="image" accessibilityLabel="Blue to green gradient"
      style={{ height: 160 }} draw={(context, { width, height }) => {
        for (let i = 0; i < 64; i++) {
          const t = i / 63;
          const rgb = [13 + 13 * t, 38 + 179 * t, 115 + 64 * t];
          context.fillStyle = "#" + rgb.map(v => Math.round(v).toString(16).padStart(2, "0")).join("");
          context.fillRect(i * width / 64, 0, width / 64 + 1, height);
        }
      }} />
  );
}

mount(() => (
  <Window id="main">
    <PlatformGate feature={canMountShader} enabled={platform.os !== "web"} fallback={<GradientCanvas />}
      render={() => <Shader testID="shader" accessible role="image" accessibilityLabel="Blue to green gradient"
        source={gradient} paused style={{ height: 160 }} />} />
  </Window>
));
