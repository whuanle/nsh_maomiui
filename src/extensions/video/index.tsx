import { useComponentStyles } from "maomi-ui";
import { PlatformGate } from "maomi-ui/platform";
import { platform, split, Video as NativeVideo, type JSX, type VideoProps as NativeVideoProps } from "nsh";

export type { VideoRef } from "nsh";

export interface VideoProps extends NativeVideoProps {
  /** Replace the player when the host is unavailable, the source is empty or decoding fails. */
  fallback?: JSX.Element;
  /** Change to retry the same source after failure. */
  retryKey?: string | number;
}

export function Video(source: VideoProps) {
  const props = useComponentStyles("Video", source);
  const [options, native] = split(props, ["fallback", "retryKey", "src", "onError"] as const);
  // Keep the native player's lifetime for callers managing their own recovery.
  if (!("fallback" in props)) {
    return <NativeVideo {...native} src={options.src} onError={options.onError} />;
  }
  return () => {
    const src = options.src;
    return <PlatformGate feature={canMountVideo} enabled={!!src} resourceKey={options.retryKey}
      fallback={options.fallback}
      render={fail => <NativeVideo {...native} src={src} onError={event => {
        fail();
        options.onError?.(event);
      }} />} />;
  };
}

/** Check the host view only. The decoder reports source errors through onError. */
export function canMountVideo(): boolean {
  return platform.idiom !== "terminal" && platform.name === platform.os;
}

export * from "./media";
export * from "./overlays";
