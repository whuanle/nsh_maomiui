import { cleanup } from "nsh";
import { parseAppLink, validScheme, type AppLink } from "../foundation/app-links";
import { focusLinkWindow, onAppLink } from "../platform/navigation";

export interface AppLinkOptions {
  /** Use the schemes declared in the application's nsh.json, or a subset of them. */
  schemes: readonly string[];
  focusWindow?: string;
  accept?: (link: AppLink) => boolean;
  onOpen?(link: AppLink): boolean | void | Promise<boolean | void>;
  onError?: (error: unknown) => void;
}

/** NSH queues cold-start URLs until the first listener, then forwards subsequent activations here. */
export function useAppLinks(options: AppLinkOptions) {
  const schemes = options.schemes.map(item => item.toLowerCase());
  if (!schemes.every(validScheme)) throw new Error("Expected custom URL schemes without ://");
  let disposed = false;
  async function open(url: string) {
    if (disposed) return false;
    const link = parseAppLink(url, schemes);
    if (!link || (options.accept && !options.accept(link))) return false;
    // Bring up the existing window even when navigation stays on the current page
    // or a dirty form needs the user to answer a guard first.
    if (options.focusWindow) focusLinkWindow(options.focusWindow);
    return (await options.onOpen?.(link)) !== false;
  }
  const stop = schemes.length ? onAppLink(url => {
    void open(url).catch(error => {
      if (!disposed) options.onError?.(error);
    });
  }) : undefined;
  cleanup(() => {
    disposed = true;
    stop?.();
  });
  return { open };
}
