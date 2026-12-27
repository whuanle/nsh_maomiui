import { useComponentStyles } from "maomi-ui";
import {
  Shader as NativeShader,
  ShaderEffect as NativeShaderEffect,
  ShaderTransition as NativeShaderTransition,
} from "nsh";
import { platform, shadersAvailable } from "nsh";

export { ScreenEffect, ScreenTransition, shadersAvailable } from "nsh";

// Web may omit the effect hosts. Resolve each native export only when mounted
// so importing the feature probe still allows a Canvas fallback.
export function Shader(props: Parameters<typeof NativeShader>[0]) {
  return NativeShader(useComponentStyles("Shader", props));
}

export function ShaderEffect(props: Parameters<typeof NativeShaderEffect>[0]) {
  return NativeShaderEffect(useComponentStyles("ShaderEffect", props));
}

export function ShaderTransition(props: Parameters<typeof NativeShaderTransition>[0]) {
  return NativeShaderTransition(useComponentStyles("ShaderTransition", props));
}
export type {
  ScreenEffectProps, ScreenTransitionProps, ShaderProps, ShaderEffectProps, ShaderTransitionProps,
} from "nsh";

/** Query shader support only on hosts that can mount graphical views. */
export function canMountShader(): boolean {
  return platform.idiom !== "terminal" && platform.name === platform.os && shadersAvailable();
}
