import { stylePart, styleParts, styleTargets, type StyleTarget as Target } from "maomi-ui";
export { isStyleTarget as isTarget, type StyleTarget as Target } from "maomi-ui";

export const targets = styleTargets;
export const partsFor = styleParts;
export const mainPart = (target: Target) => partsFor(target)[0];
export const kindOf = (target: Target, part: string) => stylePart(target, part)?.kind;

export const weights = ["400", "500", "600", "700"] as const;
export const shadows = ["none", "sm", "md", "lg"] as const;
export const dimensions = { radius: [0, 96], borderWidth: [0, 6], fontSize: [10, 28], paddingX: [0, 32] } as const;
export type Dimension = keyof typeof dimensions;
export type ColorSlot = "background" | "text" | "borderColor" | "hover" | "active" | "disabled" | "focus" | "selected" | "checked" | "pressed";
export type PartStyle = Partial<Record<ColorSlot, string> & Record<Dimension, number>> & {
  weight?: typeof weights[number];
  shadow?: typeof shadows[number];
};
export interface Override extends PartStyle {
  parts?: Record<string, PartStyle>;
}

export function colorSlots(target: Target, part: string): ColorSlot[] {
  const kind = kindOf(target, part);
  if (kind === "text") return ["text"];
  const slots: ColorSlot[] = ["background", "borderColor"];
  if (kind === "input" || (part === "class" && (target === "Button" || target === "Dialog"))) slots.push("text");
  if (kind === "check") slots.push("checked");
  if (kind === "control" || kind === "input" || kind === "option" || kind === "toggle") {
    slots.push("hover", "active", "disabled", "focus");
    if (kind === "option") slots.push("selected");
    if (kind === "toggle") slots.push("pressed");
  }
  return slots;
}

export function sizeSlots(target: Target, part: string): Dimension[] {
  const kind = kindOf(target, part);
  if (kind === "text") return ["fontSize"];
  const fields: Dimension[] = ["radius", "borderWidth"];
  if (kind !== "check" && !["indicatorClass", "markClass", "trackClass", "thumbClass", "backdropClass"].includes(part)) fields.push("paddingX");
  if (kind === "input") fields.push("fontSize");
  return fields;
}
