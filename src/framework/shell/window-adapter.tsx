import { useProviderStyles } from "../ui/design/component-styles";
import { StyledContent, type TailwindProps } from "../ui/design/tailwind";
import { signal, type JSX } from "nsh";
import { FeedbackProvider } from "../ui/composites/feedback";
import { OverlayProvider } from "../ui/composites/overlay-manager";
import { WindowScope } from "./window-context";
import { ContextBridge, PlatformContext, usePlatform } from "../ui/design/context";
import { captureContext } from "../foundation/scope";
import { Window as BaseWindow, type WindowCloseCause, type WindowOptions } from "nsh/desktop";

export type WindowCloseReason = WindowCloseCause;

/** Capture the source page while rendering, then open a separate desktop root from a callback. */
export function useWindowOpener(): typeof BaseWindow.open {
  const snapshot = captureContext();
  const platform = usePlatform();
  return (render, options) => BaseWindow.open(() => (
    <PlatformContext.Provider value={platform}>
      <ContextBridge snapshot={snapshot}>
        <WindowScope id={options.id} parent={options.parent} kind={options.kind}>
          <FeedbackProvider><OverlayProvider>{render()}</OverlayProvider></FeedbackProvider>
        </WindowScope>
      </ContextBridge>
    </PlatformContext.Provider>
  ), options);
}

export interface WindowAdapterProps extends TailwindProps {
  id: string;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean, reason: WindowCloseReason) => void;
  onClosed?: (reason: WindowCloseReason) => void;
  title?: string;
  kind?: "normal" | "dialog" | "panel" | "popup" | "overlay";
  parent?: string;
  modal?: boolean;
  defaultSize?: WindowOptions["defaultSize"];
  minSize?: WindowOptions["minSize"];
  maxSize?: WindowOptions["maxSize"];
  resizable?: boolean;
  restoreBounds?: boolean;
  children?: JSX.Element;
  testID?: string;
}

export function WindowAdapter(source: WindowAdapterProps) {
  const props = useProviderStyles("WindowAdapter", source);
  const draft = signal(props.defaultOpen ?? true);
  const open = () => props.open ?? draft();
  const options: WindowOptions = {
    id: props.id,
    kind: props.kind,
    parent: props.parent,
    modal: props.modal,
    defaultSize: props.defaultSize,
    get minSize() { return props.minSize; },
    get maxSize() { return props.maxSize; },
    get resizable() { return props.resizable; },
    restoreBounds: props.restoreBounds,
    title: props.title,
  };
  return (
    <BaseWindow
      {...options}
      open={open()}
      onOpenChange={({ open: next, reason }) => {
        if (props.open === undefined) draft.set(next);
        props.onOpenChange?.(next, reason);
        if (!next) props.onClosed?.(reason);
      }}
    >
      <WindowScope id={props.id} parent={props.parent} kind={props.kind}>
        <FeedbackProvider>
          <OverlayProvider><StyledContent source={props}>{props.children}</StyledContent></OverlayProvider>
        </FeedbackProvider>
      </WindowScope>
    </BaseWindow>
  );
}
