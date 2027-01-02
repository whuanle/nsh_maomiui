import { createPresetTheme, isStyleTarget, styleChain, styleFamilies, stylePart, validStyleReference,
  type ThemePreset, type ThemeDensity, type StyleFamily, type StyleReference } from "maomi-ui";
import { createGlassMaterial, glassRanges, type GlassSettings } from "maomi-ui-designs/glass";
import base from "../theme.json";
import {
  colorSlots, dimensions, kindOf, mainPart, partsFor, shadows, sizeSlots, weights,
  type Dimension, type Override, type PartStyle, type Target,
} from "./theme-components";
export { targets, type Override, type Target } from "./theme-components";

type Vars = Record<string, string | number>;
export interface Palette {
  name: string;
  cssVars: { theme: Vars; light: Vars; dark: Vars };
}
export interface Stop { color: string; offset: number; opacity: number }
export const familyKeys = ["radius", "borderWidth", "shadow", "background", "borderColor"] as const;
export type FamilyStyle = Pick<PartStyle, typeof familyKeys[number]>;
export interface Design {
  /** Missing in v1 drafts. Never infer a style from an editable project name. */
  style?: StyleReference;
  families?: Partial<Record<StyleFamily, FamilyStyle>>;
  primaryPill?: boolean;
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
  // Keep version 1 projects valid. Other components are written only on the first edit.
  overrides: Record<"Button" | "TextField" | "Dialog", Override> & Partial<Record<Target, Override>>;
}
export interface Project { theme: Palette; design: Design }
export interface Draft { baseline: Project; current: Project }
export const colors = Object.keys(base.cssVars.light);
const legacy = ["Button", "TextField", "Dialog"] as const;

export function partStyle(project: Project, target: Target, part: string): PartStyle {
  const entry = project.design.overrides[target];
  return (part === mainPart(target) ? entry : entry?.parts?.[part]) ?? {};
}

export function switchStyle(project: Project, ref: StyleReference): Project {
  const style = { id: ref.id, version: ref.version };
  return { ...project, design: { ...project.design, style } };
}

export function updateFamily(project: Project, family: StyleFamily, change?: FamilyStyle): Project {
  const design = { ...project.design };
  const families = { ...design.families };
  const rule = change ? { ...families[family], ...change } : {};
  for (const key of familyKeys) if (rule[key] === undefined) delete rule[key];
  if (Object.keys(rule).length) families[family] = rule;
  else delete families[family];
  if (Object.keys(families).length) design.families = families;
  else delete design.families;
  return { ...project, design };
}

export function inheritedPart(project: Project, target: Target, slot: string): FamilyStyle {
  const family = stylePart(target, slot)?.family;
  return (family && project.design.families?.[family]) ?? {};
}

// Prune empty slots so clearing the last edit also clears it from a patch.
export function updateOverride(project: Project, target: Target, part?: string, patch: Partial<PartStyle> = {}): Project {
  const overrides = { ...project.design.overrides };
  const entry = { ...overrides[target] };
  if (part) {
    const root = part === mainPart(target);
    const style: PartStyle = root ? entry : { ...entry.parts?.[part] };
    Object.assign(style, patch);
    for (const key of Object.keys(patch) as (keyof PartStyle)[]) if (style[key] === undefined) delete style[key];
    if (!root) {
      const parts = { ...entry.parts };
      if (Object.keys(style).length) parts[part] = style;
      else delete parts[part];
      if (Object.keys(parts).length) entry.parts = parts;
      else delete entry.parts;
    }
  }
  if (part && Object.keys(entry).length) overrides[target] = entry;
  else if (legacy.some(name => name === target)) overrides[target] = {};
  else delete overrides[target];
  return { ...project, design: { ...project.design, overrides } };
}

export const isHex = (value: unknown): value is string => typeof value === "string" && /^#[\da-f]{6}([\da-f]{2})?$/i.test(value);
export function baseRadius(project: Project, target?: Target, slot?: string): number {
  if (target && project.design.style) {
    const key = slot ?? mainPart(target);
    const matched = styleChain(project.design.style)?.findLast(style => style.radii?.[target]?.[key] !== undefined);
    const local = matched?.radii?.[target]?.[key];
    if (local !== undefined) return local;
  }
  return parseFloat(String(project.theme.cssVars.theme.radius));
}
export const radius = (project: Project, target?: Target) =>
  (target && (project.design.overrides[target]?.radius ?? inheritedPart(project, target, mainPart(target)).radius)) ?? baseRadius(project, target);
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
      ...(preset && { style: { id: preset, version: 1 } }),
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
/** Follow aliases across one appearance and its shared variables. Missing
 * references and cycles have no value, including during a partial reset. */
export function resolveVariable(fields: Dict, shared: Dict, key: string): unknown {
  let value = fields[key] ?? shared[key];
  if (typeof value !== "string" || !value.startsWith("var(")) return value;
  const seen = new Set([key]);
  while (typeof value === "string" && value.startsWith("var(")) {
    const name = value.slice(6, -1);
    if (seen.has(name)) return undefined;
    seen.add(name);
    value = fields[name] ?? shared[name];
  }
  return value;
}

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
function keys(obj: unknown, names: readonly string[], path: string): asserts obj is Dict {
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
        if (full) requireValue(isHex(resolveVariable(fields, dict(vars.theme) ? vars.theme : {}, key)), key);
      } else requireValue(typeof v === "number" || (typeof v === "string" && v.length <= 240 && !/[;{}<>]|url\s*\(/i.test(v)), key);
    }
  }
}
const ranges = { gap: [0, 36], border: [0, 6], fontSize: [10, 28], lineHeight: [12, 48],
  angle: [0, 360], enter: [0, 2000], exit: [0, 2000], speed: [.25, 4] };
function checkPart(target: Target, part: string, style: unknown) {
  const text = kindOf(target, part) === "text";
  const sizes = sizeSlots(target, part);
  keys(style, [...colorSlots(target, part), ...sizes, ...(!text ? ["shadow"] : []),
    ...(sizes.includes("fontSize") ? ["weight"] : []), ...(part === mainPart(target) ? ["parts"] : [])], target);
  for (const [key, v] of Object.entries(style)) {
    const path = target + "." + part + "." + key;
    if (key === "parts") {
      keys(v, partsFor(target).slice(1), path);
      for (const [slot, props] of Object.entries(v)) checkPart(target, slot, props);
    } else checkProperty(key, v, path);
  }
}

function checkProperty(key: string, v: unknown, path: string) {
  if (key === "weight") requireValue(weights.some(w => w === v), path);
  else if (key === "shadow") requireValue(shadows.some(w => w === v), path);
  else if (Object.hasOwn(dimensions, key)) {
    const [min, max] = dimensions[key as Dimension];
    requireValue(inRange(v, min, max), path);
  } else requireValue(isHex(v) || colors.some(name => v === "var(--" + name + ")"), path);
}

// An absent plug-in must not invalidate the whole saved draft. Preserve its data
// without applying it, and validate the slot contract again when it is installed.
function checkExtension(value: unknown, path: string, root = true) {
  keys(value, [...Object.keys(dimensions), "shadow", "weight", "background", "text", "borderColor", "hover",
    "active", "disabled", "focus", "selected", "checked", "pressed", ...(root ? ["parts"] : [])], path);
  for (const [key, v] of Object.entries(value)) {
    if (key !== "parts") checkProperty(key, v, path);
    else {
      requireValue(dict(v), path);
      for (const [slot, style] of Object.entries(v)) {
        requireValue(/^(class|\w+Class)$/.test(slot), slot);
        checkExtension(style, slot, false);
      }
    }
  }
}

export function checkProject(value: unknown): asserts value is Project {
  safe(value);
  keys(value, ["theme", "design"], "project");
  checkTheme(value.theme, true);
  const d = value.design;
  const options = { density: ["compact", "standard", "comfortable"], weight: ["400", "500", "600", "700"],
    gradient: ["linear", "radial", "none"], transition: ["slide", "fade", "none"], easing: ["linear", "easeIn", "easeOut", "easeInOut"] };
  keys(d, [...Object.keys(ranges), ...Object.keys(options), "control", "glassDialog", "optics", "glass", "overrides", "stops",
    "style", "families", "primaryPill"], "design");
  if ("style" in d) {
    keys(d.style, ["id", "version"], "style");
    requireValue(validStyleReference({ id: d.style.id as string, version: d.style.version as number }), "style");
  }
  if ("primaryPill" in d) requireValue(typeof d.primaryPill === "boolean", "primaryPill");
  if ("families" in d) {
    keys(d.families, styleFamilies, "families");
    for (const [name, rule] of Object.entries(d.families)) {
      keys(rule, familyKeys, name);
      for (const [key, v] of Object.entries(rule)) checkProperty(key, v, name + "." + key);
    }
  }
  if ("control" in d) requireValue(inRange(d.control, 0, 2000), "control");
  for (const [k, [min, max]] of Object.entries(ranges)) requireValue(inRange(d[k], min, max), k);
  for (const [k, allowed] of Object.entries(options)) requireValue(allowed.includes(d[k] as string), k);
  requireValue((d.lineHeight as number) >= (d.fontSize as number), "lineHeight");
  requireValue(typeof d.glassDialog === "boolean" && typeof d.optics === "boolean", "glass");
  keys(d.glass, ["material", "tint", ...Object.keys(glassRanges)], "glass");
  requireValue(typeof d.glass.tint === "string" && /^#[\da-f]{6}$/i.test(d.glass.tint), "tint");
  requireValue(["liquid", "frosted", "clear", "solid"].includes(d.glass.material as string), "material");
  for (const [k, max] of Object.entries(glassRanges)) requireValue(inRange(d.glass[k], 0, max), "glass." + k);
  requireValue(dict(d.overrides), "overrides");
  for (const name of legacy) requireValue(name in d.overrides, name);
  for (const [name, style] of Object.entries(d.overrides)) {
    if (isStyleTarget(name)) checkPart(name, mainPart(name), style);
    else {
      requireValue(/^custom:[\w.-]{1,110}$/.test(name), name);
      checkExtension(style, name);
    }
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
    // A style id and its version are a single reference in portable patches.
    const change = key === "style" && dict(b[key]) && JSON.stringify(a[key]) !== JSON.stringify(b[key])
      ? b[key] : delta(a[key], b[key]);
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
