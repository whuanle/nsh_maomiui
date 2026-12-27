import { effect, lifecycle, type JSX } from "nsh";
import { PlatformContext } from "../foundation/platform-context";
import { platformServices, type CapabilityName, type PlatformServices } from "../platform/services";

export function PlatformServicesProvider(props: { services: PlatformServices; children?: JSX.Element }) {
  return PlatformContext.Provider({ value: props.services, get children() { return props.children; } });
}

export function usePlatformServices(): PlatformServices {
  return PlatformContext() ?? platformServices;
}

/** Observe permission changes when returning from system settings. Only requestPermission can prompt. */
export function useCapability(name: CapabilityName, services = usePlatformServices()) {
  const feature = services.capability(name);
  let initial = true;
  effect(() => {
    if (lifecycle() === "active" || initial) void feature.check();
    initial = false;
  });
  return feature;
}
