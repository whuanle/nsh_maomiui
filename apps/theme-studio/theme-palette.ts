import { palette } from "../../cases/project-theme";
import { colors, resolveVariable, type Project } from "../../cases/theme-project";

export const schemes = ["light", "dark"] as const;
export type Scheme = typeof schemes[number];
export const moods = ["balanced", "vivid", "muted"] as const;
export type Mood = typeof moods[number];
export const seeds = [
  ["ocean", "海蓝", "Ocean", "#1266ce"], ["pine", "松绿", "Pine", "#067861"],
  ["iris", "鸢尾", "Iris", "#7346cd"], ["rose", "玫瑰", "Rose", "#bd365f"],
  ["amber", "琥珀", "Amber", "#ad5511"], ["slate", "岩灰", "Slate", "#4c5c71"],
] as const;
export const pairs = [
  ["background", "foreground"], ["card", "card-foreground"], ["popover", "popover-foreground"],
  ["primary", "primary-foreground"], ["secondary", "secondary-foreground"], ["muted", "muted-foreground"],
  ["accent", "accent-foreground"], ["destructive", "destructive-foreground"],
] as const;
export const lockKey = (mode: Scheme, token: string) => mode + "." + token;
export interface PaletteOptions {
  mode: Scheme;
  both: boolean;
  mood: Mood;
  locked: readonly string[];
}

const rgb = (hex: string) => [1, 3, 5].map(start => parseInt(hex.slice(start, start + 2), 16));
const hex = (values: number[]) => "#" + values.map(v => Math.round(v).toString(16).padStart(2, "0")).join("");
const black = "#000000", white = "#ffffff";
function mix(a: string, b: string, amount: number) {
  const end = rgb(b);
  return hex(rgb(a).map((v, i) => v + (end[i] - v) * amount));
}
function composite(fg: string, bg: string) {
  return fg.length === 9 ? mix(bg, fg, parseInt(fg.slice(7), 16) / 255) : fg;
}
function luminance(value: string) {
  const [r, g, b] = rgb(value).map(c => {
    const n = c / 255;
    return n <= .04045 ? n / 12.92 : ((n + .055) / 1.055) ** 2.4;
  });
  return .2126 * r + .7152 * g + .0722 * b;
}
export function contrast(a: string, b: string) {
  const x = luminance(a), y = luminance(b);
  return (Math.max(x, y) + .05) / (Math.min(x, y) + .05);
}

// Keep the original ink when legible. Otherwise move only as far as necessary
// toward the better of black and white, measuring the rounded sRGB result.
function legible(ink: string, surface: string, min = 4.5) {
  if (contrast(composite(ink, surface), surface) >= min) return ink;
  const pole = contrast(white, surface) > contrast(black, surface) ? white : black;
  let lo = 0, hi = 1;
  for (let i = 0; i < 10; i++) {
    const mid = (lo + hi) / 2;
    if (contrast(mix(ink, pole, mid), surface) >= min) hi = mid;
    else lo = mid;
  }
  return mix(ink, pole, hi);
}

// Rotate the seed's hue for categorical chart colors, without carrying its
// brightness into the other appearance. Neutral seeds still need distinct series.
function wheel(seed: string, degrees: number) {
  const [r, g, b] = rgb(seed);
  const top = Math.max(r, g, b), range = top - Math.min(r, g, b);
  const hue = !range ? 3.6 : top === r ? (g - b) / range : top === g ? (b - r) / range + 2 : (r - g) / range + 4;
  const h = (hue + degrees / 60 + 6) % 6;
  return hex([0, 4, 2].map(n => {
    const k = (n + h) % 6;
    return 255 * Math.max(0, Math.min(1, Math.abs(k - 3) - 1));
  }));
}

function buildScheme(seed: string, mode: Scheme, mood: Mood, preserveSeed: boolean) {
  const dark = mode === "dark";
  const paper = dark ? black : white, ink = dark ? white : black;
  const strength = { muted: .28, balanced: .62, vivid: 1 }[mood];
  const neutral = (tone: number, tint: number) => mix(mix(paper, ink, tone), seed, tint * strength);
  const background = neutral(dark ? .068 : .022, .075);
  const card = neutral(dark ? .122 : 0, dark ? .106 : .008);
  const foreground = neutral(dark ? .94 : .925, .11);
  const brand = mix(seed, wheel(seed, 0), mood === "vivid" ? .14 : 0);
  const primary = preserveSeed ? seed : legible(dark ? mix(brand, white, .45) : brand, background);
  const destructive = dark ? "#ff8799" : "#bb2543";
  const onSolid = (bg: string) => contrast(bg, white) >= 4.5 ? white : legible("#14171e", bg);
  const next: Record<string, string> = {
    background, foreground, card, "card-foreground": "var(--foreground)",
    popover: neutral(dark ? .154 : .006, .046), "popover-foreground": "var(--foreground)",
    primary, "primary-foreground": onSolid(primary),
    secondary: neutral(dark ? .2 : .04, .12), "secondary-foreground": "var(--foreground)",
    muted: neutral(dark ? .173 : .048, .056), "muted-foreground": neutral(dark ? .72 : .665, .14),
    accent: mix(card, primary, .12 + strength * .13), "accent-foreground": "var(--foreground)",
    destructive, "destructive-foreground": onSolid(destructive),
    border: neutral(dark ? .263 : .096, .119), input: neutral(dark ? .42 : .155, .144),
    ring: "var(--primary)", "chart-1": "var(--primary)",
  };
  [145, 288, 68, 212].forEach((degrees, i) => {
    const hue = mix(wheel(seed, degrees), "#808080", .46 - strength * .32);
    next["chart-" + (i + 2)] = legible(mix(hue, ink, dark ? .38 : .24), card, 3.2);
  });
  return next;
}

export function contrastReport(project: Project, mode: Scheme) {
  const lookup = palette(project, mode);
  const canvas = composite(lookup("background"), mode === "light" ? white : black);
  return pairs.map(([surface, text]) => {
    const base = surface === "background" ? canvas : composite(lookup(surface), canvas);
    const ink = lookup(text);
    const ratio = contrast(composite(ink, base), base);
    return { surface, text, base, ink, ratio };
  });
}

// Batch edits share one history entry. Keep extra keys imported from an app.
// A locked alias whose source changes is frozen to its previous visible value.
export function recolor(project: Project, options: PaletteOptions, seed?: string) {
  const brand = seed === "primary" ? palette(project, options.mode)("primary") : seed;
  const vars = project.theme.cssVars;
  const cssVars = { ...vars };
  const next = { ...project, theme: { ...project.theme, cssVars } };
  for (const mode of schemes) {
    if (!options.both && mode !== options.mode) continue;
    const source = palette(project, mode);
    const locked = (name: string) => options.locked.includes(lockKey(mode, name));
    const target = cssVars[mode] = { ...vars[mode] };
    // Temporarily pin the resolved values, including aliases whose sources
    // might be repaired earlier in this pass.
    const pinned = colors.filter(locked);
    for (const name of pinned) target[name] = source(name);
    if (brand) {
      const generated = buildScheme(brand.slice(0, 7), mode, options.mood, seed === "primary" && mode === options.mode);
      if (seed === "primary" && mode === options.mode) generated.primary = brand;
      for (const name of colors) if (!locked(name)) target[name] = generated[name];
    }
    // Correct the base foreground before testing any tokens that refer to it.
    for (const [surface, text] of pairs) {
      if (locked(text)) continue;
      const lookup = palette(next, mode);
      const canvas = composite(lookup("background"), mode === "light" ? white : black);
      const base = surface === "background" ? canvas : composite(lookup(surface), canvas);
      const current = lookup(text);
      const fixed = legible(current, base);
      if (fixed !== current) target[text] = fixed;
    }
    // Restore the original reference if it still resolves to the locked
    // color. Generating new references can otherwise introduce a cycle.
    for (const name of pinned) {
      target[name] = vars[mode][name];
      if (resolveVariable(target, vars.theme, name) !== source(name)) target[name] = source(name);
    }
  }
  return next;
}
