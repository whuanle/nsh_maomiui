import type { JSX, Size } from "nsh";
import type { WindowOptions } from "nsh/desktop";
import { FeedbackProvider } from "../ui/composites/feedback";
import { OverlayProvider } from "../ui/composites/overlay-manager";
import { WindowScope } from "./window-context";
import { EmbeddedViewport } from "../platform/window-info";

interface WindowContentProps extends Pick<WindowOptions, "id" | "parent" | "kind"> {
  main?: boolean;
  top?: number;
  size?: () => Size;
  children?: JSX.Element;
}

/** Establish window-local services and queues under the destination host. */
export function WindowContent(props: WindowContentProps) {
  return (
    <EmbeddedViewport.Provider value={props.size ? { id: props.id, size: props.size } : null}>
      <WindowScope id={props.id} parent={props.parent} kind={props.kind} main={props.main}>
        <FeedbackProvider top={props.top}>
          <OverlayProvider>{props.children}</OverlayProvider>
        </FeedbackProvider>
      </WindowScope>
    </EmbeddedViewport.Provider>
  );
}
