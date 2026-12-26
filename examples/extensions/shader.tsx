import { mount, Text } from "nsh";
import { PlatformGate, Window } from "maomi-ui/platform";
import { canMountShader, Shader } from "maomi-ui-shader";

const gradient = `
fn shade(uv: vec2f) -> vec4f {
  return mix(vec4f(0.05, 0.15, 0.45, 1.0), vec4f(0.1, 0.85, 0.7, 1.0), uv.x);
}`;

mount(() => (
  <Window id="main">
    <PlatformGate feature={canMountShader} fallback={<Text>Shader unavailable</Text>}
      render={() => <Shader testID="shader" accessible role="image" accessibilityLabel="Blue to green gradient"
        source={gradient} paused style={{ height: 160 }} />} />
  </Window>
));
