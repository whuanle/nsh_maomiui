import { ShaderEffect } from "maomi-ui-shader";
import { type GlassSettings } from "maomi-ui-designs/glass";

// The effect occupies only the material layer. Text, focus rings and the grip
// are siblings of this view, never part of the sampled texture.
const lens = `
struct Uniforms {
  corner: f32, depth: f32, dispersion: f32, blur: f32, rim: f32,
  saturation: f32, opacity: f32, tint: vec4f
}
fn shade(uv: vec2f) -> vec4f {
  let size = max(nsh.size, vec2f(1.0));
  let halfSize = 0.5 * size;
  let pos = (uv - vec2f(0.5)) * size;
  let radius = min(uniforms.corner, min(halfSize.x, halfSize.y));
  let q = abs(pos) - halfSize + radius;
  let edge = radius - length(max(q, vec2f(0.0))) - min(max(q.x,q.y),0.0);
  let mask = smoothstep(-0.5, 0.5, edge);
  let band = 1.0 - smoothstep(0.0, max(8.0, radius), edge);
  let normal = normalize(max(q,vec2f(0.0)) + vec2f(0.001)) * sign(pos);
  let dir = normal * band / size;
  let center = uv - dir * uniforms.depth;
  let offset = dir * uniforms.dispersion;
  var color = vec3f(sample_backdrop(center + offset).r, sample_backdrop(center).g,
                    sample_backdrop(center - offset).b);
  if (uniforms.blur > 0.0) {
    var acc = vec3f(0.0);
    for (var i = 0; i < 12; i = i + 1) {
      let phase = f32(i) * 2.399963;
      let delta = vec2f(cos(phase),sin(phase)) * sqrt((f32(i)+0.5)/12.0);
      acc += sample_backdrop(center + delta * uniforms.blur / size).rgb;
    }
    color = mix(acc / 12.0, color, 0.12 + 0.65 * band);
  }
  let luma = dot(color,vec3f(0.2126,0.7152,0.0722));
  color = mix(vec3f(luma), color, uniforms.saturation);
  color = mix(color,uniforms.tint.rgb,uniforms.opacity);
  let light = max(0.0, dot(normal,vec2f(-0.55,-0.83)));
  let shine = exp(-max(edge,0.0)*0.33) * (0.15 + 0.85*light) * uniforms.rim;
  return vec4f(clamp(color + vec3f(shine),vec3f(0.0),vec3f(1.0)), mask);
}`;

export function GlassLens(props: { value: GlassSettings }) {
  return <ShaderEffect source={lens} testID="glass-lens" accessibilityElementsHidden
    style={{ position: "absolute", top: 0, bottom: 0, left: 0, right: 0, pointerEvents: "none" }}
    uniforms={{ corner: props.value.radius, depth: props.value.refraction, dispersion: props.value.dispersion,
      blur: props.value.blur, saturation: props.value.saturation, rim: props.value.highlight,
      opacity: props.value.fillOpacity, tint: props.value.tint }} />;
}
