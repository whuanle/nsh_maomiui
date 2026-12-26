import { signal, type JSX } from "nsh";
import { FeedbackProvider } from "./feedback";
import { Window as BaseWindow, type WindowCloseCause, type WindowOptions } from "nsh/desktop";

export type WindowCloseReason = WindowCloseCause;

export interface WindowAdapterProps {
  id: string;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean, reason: WindowCloseReason) => void;
  onClosed?: (reason: WindowCloseReason) => void;
  title?: string;
  kind?: "normal" | "dialog" | "panel" | "popup" | "overlay";
  parent?: string;
  modal?: boolean;
  defaultSize?: { width: number; height: number };
  restoreBounds?: boolean;
  children?: JSX.Element;
  testID?: string;
}

export function WindowAdapter(props: WindowAdapterProps) {
  const draft = signal(props.defaultOpen ?? true);
  const open = () => props.open ?? draft();
  const options: WindowOptions = {
    id: props.id,
    kind: props.kind,
    parent: props.parent,
    modal: props.modal,
    defaultSize: props.defaultSize,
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
      <FeedbackProvider>{props.children}</FeedbackProvider>
    </BaseWindow>
  );
}
