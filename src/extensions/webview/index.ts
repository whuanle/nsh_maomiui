import { withComponentStyles } from "maomi-ui";
import { platform, WebView as NativeWebView } from "nsh";

export const WebView = withComponentStyles("WebView", NativeWebView);
export type { WebViewProps, WebViewRef } from "nsh";

/** Check the runtime without mounting a view or navigating to a page. */
export async function canMountWebView(): Promise<boolean> {
  if (platform.idiom === "terminal" || platform.name !== platform.os) return false;
  try {
    return await WebView.available();
  } catch {
    return false;
  }
}
