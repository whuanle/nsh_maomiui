import { platform, shadersAvailable } from "nsh";

export {
  ScreenEffect, ScreenTransition, Shader, ShaderEffect, ShaderTransition, shadersAvailable,
} from "nsh";
export type {
  ScreenEffectProps, ScreenTransitionProps, ShaderProps, ShaderEffectProps, ShaderTransitionProps,
} from "nsh";

/** Query shader support only on hosts that can mount graphical views. */
export function canMountShader(): boolean {
  return platform.idiom !== "terminal" && platform.name === platform.os && shadersAvailable();
}
