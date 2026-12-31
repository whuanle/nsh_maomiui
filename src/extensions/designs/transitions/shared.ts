export const motionKeys = [
  "appear", "preset", "exitPreset", "reverse", "duration", "exitDuration", "delay", "easing", "spring",
] as const;

export function nonnegative(value: number | undefined, fallback = 0) {
  return value !== undefined && Number.isFinite(value) ? Math.max(0, value) : fallback;
}
