import { computed, type JSX } from "nsh";
import { createContext } from "maomi-ui";

export type GlassPreset = "liquid" | "mist" | "smoke" | "amber" | "prism";
export type GlassMaterial = "clear" | "frosted" | "liquid" | "solid";
export interface GlassSettings {
  material: GlassMaterial;
  tint: string;
  fillOpacity: number;
  blur: number;
  refraction: number;
  dispersion: number;
  highlight: number;
  saturation: number;
  radius: number;
  duration: number;
  shadow: number;
}

// NSH accepts backdrop filters and a native material request. It has no controls for
// the sample offsets used by the prototype's WebGL fragment shader.
export const glassCapabilities = { refraction: false, dispersion: false } as const;
export const glassRanges = {
  fillOpacity: 1, blur: 64, refraction: 80, dispersion: 18, highlight: 1,
  saturation: 3, radius: 96, duration: 2000, shadow: 1,
} as const;

const presets: Record<GlassPreset, GlassSettings> = {
  liquid: { material: "liquid", tint: "#dde6ff", fillOpacity: .13, blur: 12, refraction: 36, dispersion: 3,
    highlight: .76, saturation: 1.15, radius: 40, duration: 440, shadow: .15 },
  mist: { material: "frosted", tint: "#d9f4ff", fillOpacity: .34, blur: 38, refraction: 9, dispersion: 0,
    highlight: .49, saturation: 1.05, radius: 32, duration: 520, shadow: .22 },
  smoke: { material: "frosted", tint: "#170e34", fillOpacity: .51, blur: 18, refraction: 22, dispersion: 2,
    highlight: .48, saturation: .82, radius: 26, duration: 340, shadow: .34 },
  amber: { material: "frosted", tint: "#ffa65c", fillOpacity: .29, blur: 22, refraction: 31, dispersion: 4,
    highlight: .83, saturation: 1.12, radius: 46, duration: 580, shadow: .21 },
  prism: { material: "liquid", tint: "#bbabff", fillOpacity: .22, blur: 5, refraction: 60, dispersion: 13,
    highlight: .96, saturation: 1.25, radius: 54, duration: 690, shadow: .18 },
};

export function createGlassMaterial(base: GlassPreset | GlassSettings = "liquid",
  patch: Partial<GlassSettings> = {}): GlassSettings {
  const defaults = typeof base === "string" ? presets[base] : base;
  const result = { ...defaults };
  if (patch.tint && /^#[\da-f]{6}$/i.test(patch.tint)) result.tint = patch.tint;
  if (patch.material && ["clear", "frosted", "liquid", "solid"].includes(patch.material)) result.material = patch.material;
  for (const key of Object.keys(glassRanges) as (keyof typeof glassRanges)[]) {
    const value = patch[key];
    if (value !== undefined && Number.isFinite(value)) result[key] = Math.max(0, Math.min(glassRanges[key], value));
  }
  return result;
}

const Glass = /* @__PURE__ */ createContext<() => GlassSettings | undefined>(() => undefined);
export function useGlassMaterial() { return Glass(); }

/** The nearest preset establishes a new base. A partial value alone inherits all other fields. */
export function GlassProvider(props: { preset?: GlassPreset; value?: Partial<GlassSettings>; disabled?: boolean; children?: JSX.Element }) {
  const inherited = useGlassMaterial();
  const resolved = computed(() => props.disabled ? inherited() : createGlassMaterial(props.preset ?? inherited() ?? "liquid", props.value));
  return <Glass.Provider value={resolved}>{props.children}</Glass.Provider>;
}
