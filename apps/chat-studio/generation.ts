// These are request preferences. The model decides which nonzero effort levels are distinct.
export const efforts = {
  default: "默认", none: "关闭", minimal: "极低", low: "低", medium: "中", high: "高", xhigh: "极高",
};
export const visionModes = { off: "关闭", low: "低", auto: "自动", high: "高" };
export const imageSizes = { low: 512, auto: 1280, high: 1920 };
export type Effort = keyof typeof efforts;
export type Vision = keyof typeof visionModes;
export type Generation = { effort: Effort; vision: Vision };
export const defaults: Generation = { effort: "default", vision: "off" };

export function generation(value: { effort?: unknown; vision?: unknown; quick?: unknown }): Generation {
  const effort = typeof value.effort === "string" && Object.hasOwn(efforts, value.effort)
    ? value.effort as Effort : value.quick === true ? "none" : "default";
  const vision = typeof value.vision === "string" && Object.hasOwn(visionModes, value.vision)
    ? value.vision as Vision : "off";
  return { effort, vision };
}
