import { useComponentStyles } from "maomi-ui";
import * as host from "nsh";
import { platform, shadersAvailable, type ScreenEffectProps, type ScreenTransitionProps,
  type ShaderProps, type ShaderEffectProps, type ShaderTransitionProps } from "nsh";

export { shadersAvailable } from "nsh";
export type { ScreenEffectProps, ScreenTransitionProps, ShaderProps, ShaderEffectProps, ShaderTransitionProps };

// Several native effects are absent from the browser's ES module. A static named
// import fails during linking, before any feature probe or fallback can run.
function optional<K extends "Shader" | "ShaderEffect" | "ShaderTransition" | "ScreenEffect" | "ScreenTransition">(name: K) {
  return host[name];
}

export function Shader(props: ShaderProps) {
  return optional("Shader")?.(useComponentStyles("Shader", props)) ?? null;
}

export function ShaderEffect(props: ShaderEffectProps) {
  return optional("ShaderEffect")?.(useComponentStyles("ShaderEffect", props)) ?? null;
}

export function ShaderTransition(props: ShaderTransitionProps) {
  return optional("ShaderTransition")?.(useComponentStyles("ShaderTransition", props)) ?? null;
}

export function ScreenEffect(props: ScreenEffectProps) {
  return optional("ScreenEffect")?.(props) ?? null;
}

export function ScreenTransition(props: ScreenTransitionProps) {
  return optional("ScreenTransition")?.(props) ?? null;
}

/** Query shader support only on hosts that can mount the complete effect group. */
export function canMountShader(): boolean {
  return platform.idiom !== "terminal" && platform.name === platform.os && shadersAvailable()
    && typeof optional("ShaderEffect") === "function" && typeof optional("ShaderTransition") === "function"
    && typeof optional("ScreenEffect") === "function" && typeof optional("ScreenTransition") === "function";
}
