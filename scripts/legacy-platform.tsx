// Only the opt-in compatibility archive maps maomi-ui/platform to this entry.
import {
  canMount as check, PlatformGate as Gate, type PlatformFeature as Builtin,
  type PlatformGateProps as GateProps, type PlatformProbe,
} from "./platform";
import { canMountTerminal } from "./terminal";
import { canMountVideo } from "./video";
import { canMountShader } from "./shader";
import { canMountWebView } from "./webview";

export * from "./platform";
/** @deprecated Import from maomi-ui-terminal. */
export { Terminal, type TerminalProps, type TerminalRef } from "./terminal";
/** @deprecated Import from maomi-ui-webview. */
export { WebView, type WebViewProps, type WebViewRef } from "./webview";

export * from "./video";
export * from "./shader";

export type PlatformFeature = Builtin | "WebView" | "Terminal" | "Video" | "Shader";
export interface PlatformGateProps extends Omit<GateProps, "feature"> {
  feature: PlatformFeature | PlatformProbe;
}

function resolve(feature: PlatformGateProps["feature"]) {
  if (feature === "WebView") return canMountWebView;
  if (feature === "Terminal") return canMountTerminal;
  if (feature === "Video") return canMountVideo;
  if (feature === "Shader") return canMountShader;
  return feature;
}

export function canMount(feature: Exclude<PlatformFeature, "WebView"> | (() => boolean)): boolean;
export function canMount(feature: PlatformGateProps["feature"]): boolean | Promise<boolean>;
export function canMount(feature: PlatformGateProps["feature"]): boolean | Promise<boolean> {
  return check(resolve(feature));
}

export function PlatformGate(props: PlatformGateProps) {
  return <Gate feature={resolve(props.feature)} enabled={props.enabled} resourceKey={props.resourceKey}
    pending={props.pending} fallback={props.fallback} render={props.render} />;
}
