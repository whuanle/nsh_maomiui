import type { JSX } from "nsh";
import type { WindowOptions } from "nsh/desktop";
import { FeedbackProvider } from "../ui/composites/feedback";
import { OverlayProvider } from "../ui/composites/overlay-manager";
import { WindowScope } from "./window-context";

interface WindowContentProps extends Pick<WindowOptions, "id" | "parent" | "kind"> {
  main?: boolean;
  top?: number;
  children?: JSX.Element;
}

/** Establish window-local services and queues under the destination host. */
export function WindowContent(props: WindowContentProps) {
  return (
    <WindowScope id={props.id} parent={props.parent} kind={props.kind} main={props.main}>
      <FeedbackProvider top={props.top}>
        <OverlayProvider>{props.children}</OverlayProvider>
      </FeedbackProvider>
    </WindowScope>
  );
}
