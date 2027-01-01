// Horizontal positions are percentages of the width. The sun radius follows the shorter side.
export const formats = {
  "16:9": [2560, 1440], "1:1": [1920, 1920], "9:16": [1440, 2560],
} as const;
export type Format = keyof typeof formats;
export interface Scene {
  preset: number;
  format: Format;
  x: number;
  y: number;
  radius: number;
  hills: number;
  seed: number;
  sail: boolean;
  stars: boolean;
}

export const presets = [
  { name: "暮光湾", sky: "#292153", mid: "#c66390", glow: "#ffb471", sun: "#fff1b5", water: "#38235d",
    ridge: ["#c06a79", "#834675", "#563265", "#382350", "#181631"], x: 66, y: 39, radius: 14, seed: 3 },
  { name: "薄荷岛", sky: "#17516b", mid: "#4eb0b8", glow: "#fce5ad", sun: "#fffced", water: "#093752",
    ridge: ["#739aa0", "#367b86", "#165c6b", "#0d4453", "#0c273d"], x: 35, y: 34, radius: 11, seed: 7 },
  { name: "金色海岸", sky: "#ad4c50", mid: "#ff9857", glow: "#ffd287", sun: "#fff9cd", water: "#783554",
    ridge: ["#d98761", "#bd5b55", "#963958", "#5e2948", "#2c1b35"], x: 55, y: 47, radius: 18, seed: 2 },
  { name: "月影湖", sky: "#090e37", mid: "#243d83", glow: "#ada4f3", sun: "#fff9eb", water: "#081537",
    ridge: ["#625eaa", "#464988", "#272f6c", "#151c4a", "#050d2b"], x: 47, y: 28, radius: 8, seed: 11 },
  { name: "玫瑰峡", sky: "#592a81", mid: "#ef87c4", glow: "#ffcca0", sun: "#feeaca", water: "#602871",
    ridge: ["#d777af", "#a2519c", "#713087", "#4a186b", "#250e3b"], x: 64, y: 43, radius: 16, seed: 13 },
];

export function initial(preset = 0, format: Format = "16:9"): Scene {
  const { x, y, radius, seed } = presets[preset];
  return { preset, format, x, y, radius, hills: 70, seed, sail: true, stars: true };
}

export function uniforms(scene: Scene) {
  const { sky, mid, glow, sun, water } = presets[scene.preset];
  return { sky, mid, glow, sun, water, center: [scene.x / 100, scene.y / 100], radius: scene.radius / 100 };
}

const horizon = 0.65;
export const source = `
struct Uniforms {
  sky: vec4f, mid: vec4f, glow: vec4f, sun: vec4f, water: vec4f,
  center: vec2f, radius: f32
}
fn shade(uv: vec2f) -> vec4f {
  let scale = nsh.size / max(1.0, min(nsh.size.x, nsh.size.y));
  let xy = (uv - uniforms.center) * scale;
  let edge = 1.0 / max(1.0, min(nsh.size.x, nsh.size.y));
  if (uv.y < ${horizon}) {
    let d = length(xy);
    var sky = mix(uniforms.sky, uniforms.mid, min(1.0, uv.y / 0.37));
    sky = mix(sky, uniforms.glow, clamp((uv.y - 0.37) / 0.27, 0.0, 1.0));
    let halo = max(0.0, 1.0 - d / 0.65);
    sky = mix(sky, uniforms.glow, 0.9 * halo * halo);
    sky = mix(sky, uniforms.sun, 0.34 * exp(-abs(d - uniforms.radius) * 13.0));
    return mix(uniforms.sun, sky, smoothstep(uniforms.radius, uniforms.radius + edge, d));
  }
  let depth = (uv.y - ${horizon}) / (1.0 - ${horizon});
  let layer = floor(sqrt(depth) * 88.0);
  let t = nsh.time * 0.9;
  let chop = sin(layer * 26.3 + t) * cos(xy.x * 54.0 - t + layer);
  let lake = mix(uniforms.mid, uniforms.water, min(1.0, depth * 1.32));
  let falloff = max(0.0, 1.0 - abs(xy.x) * 1.9);
  let sheen = clamp(1.0 - depth + chop * 0.14, 0.0, 1.0);
  let base = mix(lake, uniforms.glow, falloff * sheen * 0.94);
  let wobble = 0.05 * (sin(layer * 7.3 - t) + chop);
  let width = uniforms.radius * (0.3 + 0.7 * sin(layer * 13.1 + t));
  let glint = smoothstep(0.0, edge * 3.0, width - abs(xy.x + wobble));
  return mix(base, uniforms.sun, glint * sheen * 0.88);
}`;

function points(count: number, callback: (index: number) => string) {
  return Array.from({ length: count }, (_, i) => callback(i)).join("");
}

const random = (n: number) => Math.abs(Math.sin(n * 567.3) * 135.39) % 1;

// SVG is also the standalone export format. Its reflections use short strokes instead of a running GPU clock.
export function artwork(scene: Scene, background = true, maxSide = 2560) {
  const { sky, mid, glow, sun, water, ridge } = presets[scene.preset];
  const [w, h] = formats[scene.format], side = Math.min(w, h);
  const thumbnail = maxSide <= 320;
  const scale = Math.min(1, maxSide / Math.max(w, h));
  const x = Math.round(w * scene.x / 100), y = Math.round(h * scene.y / 100);
  const r = Math.round(side * scene.radius / 100), line = Math.round(h * horizon);
  const coord = (a: number, b: number) => Math.round(w * a) + "," + Math.round(h * b);
  const light = (id: string, color: string, opacity: number) =>
    '<radialGradient id="' + id + '"><stop stop-color="' + color + '" stop-opacity="' + opacity +
    '"/><stop offset="1" stop-color="' + color + '" stop-opacity="0"/></radialGradient>';
  const layers = ['<svg xmlns="http://www.w3.org/2000/svg" width="' + Math.round(w * scale) + '" height="' + Math.round(h * scale) + '" viewBox="0 0 ' + w + ' ' + h + '">'];
  if (background) {
    layers.push(`<defs>
      <linearGradient id="sky" x2="0" y2="1"><stop stop-color="${sky}"/><stop offset=".57" stop-color="${mid}"/><stop offset="1" stop-color="${glow}"/></linearGradient>
      <linearGradient id="sea" x2="0" y2="1"><stop stop-color="${mid}"/><stop offset=".76" stop-color="${water}"/></linearGradient>
      ${light("halo", glow, .91)}${light("light", sun, .52)}
    </defs>
    <rect width="${w}" height="${line + 1}" fill="url(#sky)"/>
    <circle cx="${x}" cy="${y}" r="${side * .58}" fill="url(#halo)"/>
    <circle cx="${x}" cy="${y}" r="${r * 1.8}" fill="url(#light)"/>
    <circle cx="${x}" cy="${y}" r="${r}" fill="${sun}"/>
    <rect y="${line}" width="${w}" height="${h - line}" fill="url(#sea)"/>
    <ellipse cx="${x}" cy="${line}" rx="${side * .55}" ry="${h * .35}" fill="url(#halo)"/>`);
    layers.push(points(thumbnail ? 18 : 88, i => {
      const d = (i / (thumbnail ? 18 : 88)) ** 2;
      const cx = x + (random(i + 3) - .5) * .16 * side;
      const half = r * random(i) * (.6 + d * .45);
      return `<path d="M${Math.round(cx - half)} ${Math.round(line + d * (h - line))}h${Math.round(2 * half)}" stroke="${sun}" stroke-width="${Math.round(2 + d * 8)}" opacity="${(.87 * (1 - d)).toFixed(2)}"/>`;
    }));
  }
  if (scene.stars) layers.push('<g fill="' + sun + '">' + points(thumbnail ? 12 : 86, i => {
    const sx = Math.round(w * random(i + 1)), sy = Math.round(h * random(i + 209) * .32);
    const size = Math.max(1, Math.round(random(i + 55) * side / 660));
    if (i % 15 === 2) return `<path transform="translate(${sx},${sy})" opacity=".8" d="M0-9Q1 0 7 0Q1 1 0 9Q-1 1-7 0Q-1 0 0-9Z"/>`;
    return `<circle cx="${sx}" cy="${sy}" r="${size}" opacity="${(.2 + random(i + 23) * .65).toFixed(2)}"/>`;
  }) + '</g>');
  const steps = thumbnail ? 88 : 360;
  function height(x: number, i: number) {
    const a = x * w / h + .83 * i + scene.seed;
    const valley = .5 + .14 * Math.sin(i * 2.5 + scene.seed);
    const edge = Math.pow(Math.abs(x - valley) * 1.8, 1.7);
    const noise = .053 * Math.sin(7 * a) + .024 * Math.sin(a * 18.6) + .016 * Math.sin(a * 34) +
      .008 * Math.cos(a * 73) + .004 * Math.sin(a * 143) + .002 * Math.cos(a * 267);
    const level = .5 + i * .063 - edge * (.09 + .035 * i) + noise;
    return Math.min(horizon, horizon + (level - horizon) * scene.hills / 75);
  }
  for (let i = 0; i < 4; i++) {
    const path = "M0," + line + points(steps + 1, p => "L" + coord(p / steps, height(p / steps, i))) + "L" + w + "," + line + "Z";
    layers.push(`<path fill="${ridge[i]}" d="${path}"/><path fill="${ridge[i]}" opacity=".46" transform="translate(0,${line * 1.31}) scale(1,-.31)" d="${path}"/>`);
  }
  if (scene.sail) {
    const boatX = presets[scene.preset].x >= 50 ? .35 : .66;
    layers.push(`<g transform="translate(${coord(boatX, .8)}) scale(${side / 1250})">
      <path d="M-47 -4H49L34 7H-35Z" fill="${ridge[4]}"/>
      <path d="M0-104V-10H-39Q-13-45 0-104Z" fill="${sun}"/>
      <path d="M5-84 43-10H5Z" fill="${glow}"/>
      <path d="M-33 14H32M-13 21H19M-21 28H9" stroke="${sun}" stroke-width="2" opacity=".7"/></g>`);
  }
  const coast = (p: number) => 1.05 - Math.pow(Math.abs(p - .5) * 2, 2.5) * .26 + .02 * Math.sin(p * 19 + scene.seed);
  layers.push('<path fill="' + ridge[4] + '" d="M0,' + h + points(100, i => "L" + coord(i / 99, coast(i / 99))) + "L" + w + "," + h + 'Z"/>');
  const count = thumbnail ? 38 : 112;
  layers.push('<g fill="' + ridge[4] + '">' + points(count, i => {
    const u = random(i + 144) * .4;
    const p = i % 2 ? u : 1 - u;
    const scale = (.22 + random(i + scene.seed) * 2.3) * (1 - u * 2.2) * side / 1300;
    return `<path transform="translate(${coord(p, coast(p) + .005)}) scale(${scale.toFixed(2)})" d="M0-104 -12-67 -6-70 -18-45 -10-48 -24-16 -4-20 -4 2H4V-20L24-16 10-48 18-45 6-70 12-67Z"/>`;
  }) + '</g></svg>');
  return layers.join("\n");
}
