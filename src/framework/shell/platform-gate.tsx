import { cleanup, resource, signal, type JSX } from "nsh";
import { canMount, type PlatformFeature, type PlatformProbe } from "../platform/features";
import { useProviderStyles } from "../ui/design/component-styles";
import { StyledContent, type TailwindProps } from "../ui/design/tailwind";

export interface PlatformGateProps extends TailwindProps {
  feature: PlatformFeature | PlatformProbe;
  /** Disable for a policy restriction or an optional backend omitted by this build. */
  enabled?: boolean;
  /** Replacing the resource or retrying after failure starts a new probe and owner. */
  resourceKey?: string | number;
  pending?: JSX.Element;
  fallback: JSX.Element;
  /** Lazily mount the resource. Pass fail to the native onError handler. */
  render: (fail: () => void) => JSX.Element;
}

export function PlatformGate(source: PlatformGateProps) {
  const props = useProviderStyles("PlatformGate", source);
  const content = () => {
    if (props.enabled === false) return props.fallback;
    void props.resourceKey;
    const check = canMount(props.feature);
    if (check === false) return props.fallback;
    // This scope owns exactly one probe and resource. A late error from an old
    // source must not close the resource mounted by the next scope.
    const ready = check === true ? undefined : resource(() => check);
    const failed = signal(false);
    return () => {
      if (ready?.loading()) return props.pending ?? null;
      if (failed() || (ready && !ready())) return props.fallback;
      let active = true;
      cleanup(() => { active = false; });
      return props.render(() => { if (active) failed.set(true); });
    };
  };
  return <StyledContent source={props}>{content}</StyledContent>;
}
