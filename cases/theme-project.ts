import { createPresetTheme, type ThemePreset, type ThemeDensity } from "maomi-ui";
import { createGlassMaterial, glassRanges, type GlassSettings } from "maomi-ui-designs/glass";
import base from "../theme.json";

type Vars = Record<string, string | number>;
export interface Palette {
  name: string;
  cssVars: { theme: Vars; light: Vars; dark: Vars };
}
export type Target = "Button" | "TextField" | "Dialog";
export interface Override {
  radius?: number;
  background?: string;
  hover?: string;
  disabled?: string;
  text?: string;
}
export interface Stop { color: string; offset: number; opacity: number }
export interface Design {
  density: ThemeDensity;
  gap: number;
  border: number;
  fontSize: number;
  lineHeight: number;
  weight: "400" | "500" | "600" | "700";
  glass: GlassSettings;
  glassDialog: boolean;
  optics: boolean;
  gradient: "linear" | "radial" | "none";
  angle: number;
  stops: Stop[];
  enter: number;
  exit: number;
  speed: number;
  /** Optional for projects written before per-control timing was added. */
  control?: number;
  transition: "slide" | "fade" | "none";
  easing: "linear" | "easeIn" | "easeOut" | "easeInOut";
  overrides: Record<Target, Override>;
}
export interface Project { theme: Palette; design: Design }
export interface Draft { baseline: Project; current: Project }
export const targets: Target[] = ["Button", "TextField", "Dialog"];
export const colors = ["primary", "primary-foreground", "background", "foreground", "border", "card", "destructive",
  "accent", "chart-1", "chart-2", "chart-3", "chart-4", "chart-5", "muted-foreground", "ring"];
export const isHex = (value: unknown): value is string => typeof value === "string" && /^#[\da-f]{6}([\da-f]{2})?$/i.test(value);
export const radius = (project: Project, target?: Target) =>
  (target && project.design.overrides[target].radius) ?? parseFloat(String(project.theme.cssVars.theme.radius));
export const rgba = (stop: Stop) => stop.color.slice(0, 7) + Math.round(stop.opacity * 255).toString(16).padStart(2, "0");
export function gradient(design: Design) {
  if (design.gradient === "none") return undefined;
  const stops = design.stops.map(stop => rgba(stop) + " " + stop.offset + "%").join(", ");
  return design.gradient === "linear" ? "linear-gradient(" + design.angle + "deg, " + stops + ")" : "radial-gradient(circle, " + stops + ")";
}

export function newProject(preset?: ThemePreset): Project {
  const env = preset && createPresetTheme(preset);
  const vars = env?.palette?.cssVars;
  return {
    theme: { ...base, name: preset ?? base.name, cssVars: {
      theme: { ...base.cssVars.theme, ...vars?.theme }, light: { ...base.cssVars.light, ...vars?.light },
      dark: { ...base.cssVars.dark, ...vars?.dark },
    } },
    design: {
      density: env?.density ?? "standard", gap: 12, border: 1, fontSize: 14, lineHeight: 22, weight: "500",
      glass: createGlassMaterial("mist", { fillOpacity: .74 }), glassDialog: false, optics: false,
      gradient: "linear", angle: 125, stops: [
        { color: "#172558", offset: 0, opacity: 1 }, { color: "#435ed7", offset: 54, opacity: .92 },
        { color: "#139c96", offset: 100, opacity: 1 },
      ],
      enter: 260, exit: 160, control: 280, speed: 1, transition: "fade", easing: "easeOut",
      overrides: { Button: {}, TextField: {}, Dialog: {} },
    },
  };
}

type Dict = Record<string, unknown>;
const dict = (v: unknown): v is Dict => !!v && typeof v === "object" && !Array.isArray(v);
function requireValue(valid: unknown, key: string): asserts valid {
  if (!valid) throw new Error("Invalid theme field · " + key);
}
const inRange = (v: unknown, min: number, max: number) => typeof v === "number" && Number.isFinite(v) && v >= min && v <= max;
function safe(value: unknown, depth = 0) {
  requireValue(depth <= 14, "nesting");
  if (typeof value === "number") requireValue(Number.isFinite(value), "number");
  if (value && typeof value === "object") for (const [key, item] of Object.entries(value)) {
    requireValue(!["__proto__", "prototype", "constructor"].includes(key) && key.length <= 128, key);
    safe(item, depth + 1);
  }
}
function keys(obj: unknown, names: string[], path: string): asserts obj is Dict {
  requireValue(dict(obj), path);
  for (const key of Object.keys(obj)) requireValue(names.includes(key), path + "." + key);
}
function checkTheme(theme: unknown, full: boolean) {
  requireValue(dict(theme), "theme");
  if ("version" in theme) requireValue(theme.version === 1, "version");
  if (full || "name" in theme) requireValue(typeof theme.name === "string" && theme.name.trim() && theme.name.length <= 80, "name");
  if (!full && !("cssVars" in theme)) return;
  keys(theme.cssVars, ["light", "dark", "theme"], "cssVars");
  const vars = theme.cssVars;
  for (const mode of ["theme", "light", "dark"] as const) {
    if (!full && !(mode in vars)) continue;
    const fields = vars[mode];
    requireValue(dict(fields), mode);
    if (full) for (const key of Object.keys(base.cssVars[mode])) requireValue(key in fields, mode + "." + key);
    for (const [key, v] of Object.entries(fields)) {
      requireValue(/^[\w-]{1,80}$/.test(key), key);
      if (key === "radius") requireValue((typeof v === "number" || (typeof v === "string" && /^\d+(\.\d+)?px$/.test(v)))
        && inRange(parseFloat(String(v)), 0, 96), key);
      else if (key in base.cssVars.light) {
        requireValue(isHex(v) || (typeof v === "string" && /^var\(--[\w-]+\)$/.test(v)), mode + "." + key);
        if (full) {
          const seen = new Set<string>();
          let ref: unknown = v;
          while (typeof ref === "string" && ref.startsWith("var(")) {
            requireValue(!seen.has(ref), key);
            seen.add(ref);
            const id = ref.slice(6, -1);
            ref = fields[id] ?? (dict(vars.theme) ? vars.theme[id] : undefined);
          }
          requireValue(isHex(ref), key);
        }
      } else requireValue(typeof v === "number" || (typeof v === "string" && v.length <= 240 && !/[;{}<>]|url\s*\(/i.test(v)), key);
    }
  }
}
const ranges = { gap: [0, 36], border: [0, 6], fontSize: [10, 28], lineHeight: [12, 48],
  angle: [0, 360], enter: [0, 2000], exit: [0, 2000], speed: [.25, 4] };
export function checkProject(value: unknown): asserts value is Project {
  safe(value);
  keys(value, ["theme", "design"], "project");
  checkTheme(value.theme, true);
  const d = value.design;
  const options = { density: ["compact", "standard", "comfortable"], weight: ["400", "500", "600", "700"],
    gradient: ["linear", "radial", "none"], transition: ["slide", "fade", "none"], easing: ["linear", "easeIn", "easeOut", "easeInOut"] };
  keys(d, [...Object.keys(ranges), ...Object.keys(options), "control", "glassDialog", "optics", "glass", "overrides", "stops"], "design");
  if ("control" in d) requireValue(inRange(d.control, 0, 2000), "control");
  for (const [k, [min, max]] of Object.entries(ranges)) requireValue(inRange(d[k], min, max), k);
  for (const [k, allowed] of Object.entries(options)) requireValue(allowed.includes(d[k] as string), k);
  requireValue((d.lineHeight as number) >= (d.fontSize as number), "lineHeight");
  requireValue(typeof d.glassDialog === "boolean" && typeof d.optics === "boolean", "glass");
  keys(d.glass, ["material", "tint", ...Object.keys(glassRanges)], "glass");
  requireValue(typeof d.glass.tint === "string" && /^#[\da-f]{6}$/i.test(d.glass.tint), "tint");
  requireValue(["liquid", "frosted", "clear", "solid"].includes(d.glass.material as string), "material");
  for (const [k, max] of Object.entries(glassRanges)) requireValue(inRange(d.glass[k], 0, max), "glass." + k);
  keys(d.overrides, targets, "overrides");
  for (const name of targets) {
    const item = d.overrides[name];
    keys(item, name === "Dialog" ? ["radius", "background", "text"] : ["radius", "background", "hover", "disabled", "text"], name);
    for (const [key, v] of Object.entries(item)) requireValue(key === "radius" ? inRange(v, 0, 96) : isHex(v), name + "." + key);
  }
  requireValue(Array.isArray(d.stops) && d.stops.length >= 2 && d.stops.length <= 8, "stops");
  let last = 0;
  for (const stop of d.stops) {
    keys(stop, ["color", "offset", "opacity"], "stop");
    requireValue(isHex(stop.color) && stop.color.length === 7 && inRange(stop.offset, last, 100) && inRange(stop.opacity, 0, 1), "stop");
    last = stop.offset as number;
  }
}

export function validDraft(raw: unknown) {
  try {
    if (!dict(raw)) return false;
    checkProject(raw.baseline);
    checkProject(raw.current);
    return true;
  } catch { return false; }
}

// Patch objects use null to delete a local value. Arrays are atomic, including ordered stops.
function overlay(current: unknown, patch: unknown, remove = false): unknown {
  if (!dict(patch)) return patch;
  const next: Dict = dict(current) ? { ...current } : {};
  for (const [key, v] of Object.entries(patch)) {
    if (remove && v === null) delete next[key];
    else next[key] = overlay(next[key], v, remove);
  }
  return next;
}
function delta(a: unknown, b: unknown): unknown {
  if (JSON.stringify(a) === JSON.stringify(b)) return undefined;
  if (!dict(a) || !dict(b)) return b === undefined ? null : b;
  const patch: Dict = {};
  for (const key of new Set([...Object.keys(a), ...Object.keys(b)])) {
    const change = delta(a[key], b[key]);
    if (change !== undefined) patch[key] = change;
  }
  return Object.keys(patch).length ? patch : undefined;
}
export type Output = "full" | "patch" | "native";
export function exportProject(draft: Draft, format: Output) {
  checkProject(draft.current);
  return JSON.stringify(format === "native" ? draft.current.theme : {
    version: 1, kind: format, values: format === "patch" ? delta(draft.baseline, draft.current) ?? {} : draft.current,
  }, null, 2);
}
export function importProject(text: string, base: Project, mode: "merge" | "replace"): Project {
  requireValue(text.length <= 512 * 1024, "size");
  const data: unknown = JSON.parse(text);
  safe(data);
  requireValue(dict(data), "root");
  const start = mode === "merge" ? base : newProject();
  let result: unknown;
  if ("cssVars" in data) {
    checkTheme(data, false);
    result = overlay(start, { theme: data });
  } else {
    keys(data, ["version", "kind", "values"], "document");
    requireValue(data.version === 1 && ["patch", "full"].includes(data.kind as string), "version");
    keys(data.values, ["theme", "design"], "values");
    if (data.kind === "full") checkProject(data.values);
    result = data.kind === "full" && mode === "replace" ? data.values : overlay(start, data.values, data.kind === "patch");
  }
  checkProject(result);
  return result;
}
export function differences(draft: Draft, candidate: Project) {
  const lines: { path: string; before: string; after: string; conflict: boolean }[] = [];
  function visit(original: unknown, before: unknown, after: unknown, path: string) {
    if (JSON.stringify(before) === JSON.stringify(after)) return;
    if (dict(before) && dict(after)) {
      for (const key of new Set([...Object.keys(before), ...Object.keys(after)])) {
        visit(dict(original) ? original[key] : undefined, before[key], after[key], path ? path + "." + key : key);
      }
    } else lines.push({ path, before: JSON.stringify(before) ?? "—", after: JSON.stringify(after) ?? "—",
      conflict: JSON.stringify(before) !== JSON.stringify(original) });
  }
  visit(draft.baseline, draft.current, candidate, "");
  return lines;
}
