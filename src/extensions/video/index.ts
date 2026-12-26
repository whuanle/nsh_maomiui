import { platform } from "nsh";

export { Video } from "nsh";
export type { VideoProps, VideoRef } from "nsh";

/** Check the host view only. The decoder reports source errors through onError. */
export function canMountVideo(): boolean {
  return platform.idiom !== "terminal" && platform.name === platform.os;
}
