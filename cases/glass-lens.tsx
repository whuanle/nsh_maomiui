import { signal, View, type ViewStyle } from "nsh";
import { ShaderEffect } from "maomi-ui-shader";
import { type GlassSettings } from "maomi-ui-designs/glass";

// The effect occupies only the material layer. Text, focus rings and the grip
// are siblings of this view, never part of the sampled texture.
const lens = `
struct Uniforms {
  origin: vec2f, area: vec2f, inset: f32,
  corner: f32, depth: f32, dispersion: f32, blur: f32, rim: f32,
  saturation: f32, opacity: f32, tint: vec4f
}
fn shade(uv: vec2f) -> vec4f {
  let size = max(nsh.size, vec2f(1.0));
  let halfSize = 0.5 * max(uniforms.area, size);
  let pos = (uv - vec2f(0.5)) * size + (uniforms.origin + 0.5 * size - halfSize);
  let radius = min(uniforms.corner, min(halfSize.x, halfSize.y));
  let q = abs(pos) - halfSize + radius;
  let edge = radius - length(max(q, vec2f(0.0))) - min(max(q.x,q.y),0.0);
  let mask = smoothstep(-0.5, 0.5, edge);
  let band = 1.0 - smoothstep(0.0, max(8.0, radius), edge);
  let normal = normalize(max(q,vec2f(0.0)) + vec2f(0.001)) * sign(pos);
  let dir = normal * band / size;
  let center = uv - dir * uniforms.depth;
  var color = sample_backdrop(center).rgb;
  if (band > 0.0 && uniforms.dispersion > 0.0) {
    let offset = dir * uniforms.dispersion;
    color = vec3f(sample_backdrop(center + offset).r, color.g, sample_backdrop(center - offset).b);
  }
  // Fade the last part of an edge strip into the plain tinted centre.
  var weight = 1.0;
  if (uniforms.inset > 0.0) {
    weight = 1.0 - smoothstep(max(8.0, radius), uniforms.inset, edge);
  }
  let spread = weight * uniforms.blur;
  if (spread > 0.0) {
    var acc = vec3f(0.0);
    for (var i = 0; i < 12; i = i + 1) {
      let phase = f32(i) * 2.399963;
      let delta = vec2f(cos(phase),sin(phase)) * sqrt((f32(i)+0.5)/12.0);
      acc += sample_backdrop(center + delta * spread / size).rgb;
    }
    color = mix(acc / 12.0, color, 0.12 + 0.65 * band);
  }
  let luma = dot(color,vec3f(0.2126,0.7152,0.0722));
  color = mix(vec3f(luma), color, mix(1.0, uniforms.saturation, weight));
  color = mix(color,uniforms.tint.rgb,uniforms.opacity);
  let light = max(0.0, dot(normal,vec2f(-0.55,-0.83)));
  let shine = exp(-max(edge,0.0)*0.33) * (0.15 + 0.85*light) * uniforms.rim;
  return vec4f(clamp(color + vec3f(shine),vec3f(0.0),vec3f(1.0)), mask);
}`;

const absolute = { position: "absolute", pointerEvents: "none" } as const;
const fill = { ...absolute, left: 0, right: 0, top: 0, bottom: 0 } as const;

export function glassRimWidth(value: GlassSettings, width: number, height: number): number {
  // Preserve the full blur and saturation for thin, strongly coloured or transparent glass.
  if (width * height <= 240_000 || value.fillOpacity < .5 || value.blur > 16 ||
      Math.abs(value.saturation - 1) > .25) return 0;
  const reach = Math.max(8, value.radius, value.refraction + value.dispersion);
  const inset = Math.ceil(reach + value.blur + 1);
  return Math.min(width, height) > 3 * inset ? inset : 0;
}

/** Adaptive rendering keeps optics along the perimeter of large, densely populated panes. */
export function GlassLens(props: { value: GlassSettings; quality?: "full" | "adaptive" }) {
  const size = signal({ width: 0, height: 0 });
  const rimWidth = () => props.quality === "adaptive"
    ? glassRimWidth(props.value, size().width, size().height) : 0;
  function layer(x: number, y: number, style: ViewStyle, inset: number) {
    return <ShaderEffect source={lens} accessibilityElementsHidden
      testID={x === 0 && y === 0 ? "glass-lens" : undefined}
      style={{ ...absolute, ...style }}
      uniforms={{ origin: [x, y], area: inset ? [size().width, size().height] : [0, 0], inset,
        corner: props.value.radius, depth: props.value.refraction, dispersion: props.value.dispersion,
        blur: props.value.blur, saturation: props.value.saturation, rim: props.value.highlight,
        opacity: props.value.fillOpacity, tint: props.value.tint }} />;
  }
  return <View style={fill} accessibilityElementsHidden onLayout={({ bounds }) => {
    const next = bounds.size;
    if (next.width !== size().width || next.height !== size().height) size.set(next);
  }}>
    {() => {
      const w = rimWidth();
      if (!w) return layer(0, 0, fill, 0);
      const alpha = Math.round(props.value.fillOpacity * 255).toString(16).padStart(2, "0");
      return <>
        {layer(0, 0, { top: 0, left: 0, right: 0, height: w }, w)}
        {layer(0, size().height - w, { bottom: 0, left: 0, right: 0, height: w }, w)}
        {layer(0, w, { top: w, bottom: w, left: 0, width: w }, w)}
        {layer(size().width - w, w, { top: w, bottom: w, right: 0, width: w }, w)}
        <View testID="glass-lens-fill" style={{ ...absolute, top: w, bottom: w, left: w, right: w,
          backgroundColor: props.value.tint + alpha }} />
      </>;
    }}
  </View>;
}
