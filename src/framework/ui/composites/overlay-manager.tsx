import { cleanup, context, signal, type JSX } from "nsh";
import { ContextBridge } from "../design/context";
import { captureContext, type ContextSnapshot } from "../../foundation/scope";
import { Dialog, type DialogProps } from "./composites";
import { useProviderStyles } from "../design/component-styles";
import { StyledContent, type TailwindProps } from "../design/tailwind";

export interface ConfirmOptions extends Omit<DialogProps,
  "open" | "defaultOpen" | "onOpenChange" | "onConfirm" | "onCancel" | "children"> {
  title: string;
  content?: string;
  render?: () => JSX.Element;
}

interface PendingDialog {
  options: ConfirmOptions;
  source: ContextSnapshot;
  finish: (confirmed: boolean) => void;
}

function createStack() {
  const stack = signal<readonly PendingDialog[]>([]);
  let disposed = false;
  function close(entry: PendingDialog, confirmed = false) {
    if (!stack().includes(entry)) return;
    stack.set(stack().filter(item => item !== entry));
    entry.finish(confirmed);
  }
  function dismissAll() {
    const entries = stack();
    stack.set([]);
    for (const entry of entries) entry.finish(false);
  }
  cleanup(() => {
    disposed = true;
    dismissAll();
  });
  return {
    stack, close, dismissAll,
    open(entry: PendingDialog) {
      if (disposed) entry.finish(false);
      else stack.set([...stack(), entry]);
    },
  };
}

// Window-local: bridging a page must not transfer its native modal stack.
const OverlayContext = context<ReturnType<typeof createStack> | null>(null);

export function OverlayProvider(source: TailwindProps & { children?: JSX.Element }) {
  const props = useProviderStyles("OverlayProvider", source);
  const host = createStack();
  return (
    <OverlayContext.Provider value={host}>
      <>
        <StyledContent source={props}>{props.children}</StyledContent>
        <DialogStack host={host} />
      </>
    </OverlayContext.Provider>
  );
}

function DialogStack(props: { host: ReturnType<typeof createStack> }) {
  const host = props.host;
  return (
    <Each of={host.stack()} key={(entry: PendingDialog) => entry}>{read => {
      const entry = read();
      const { content, render, ...options } = entry.options;
      return (
        <ContextBridge snapshot={entry.source}>
          {Dialog({
            ...options, open: true, description: options.description ?? content,
            onConfirm: () => host.close(entry, true), onCancel: () => host.close(entry),
            get children() { return render?.(); },
          })}
        </ContextBridge>
      );
    }}</Each>
  );
}

export function useDialog() {
  const host = OverlayContext();
  if (!host) throw new Error("useDialog requires an OverlayProvider in this window");
  const source = captureContext();
  const owned = new Set<PendingDialog>();
  let disposed = false;
  cleanup(() => {
    disposed = true;
    for (const entry of owned) host.close(entry);
  });
  return {
    confirm(options: ConfirmOptions) {
      if (disposed) return Promise.resolve(false);
      return new Promise<boolean>(resolve => {
        const entry: PendingDialog = {
          source, options,
          finish(result) {
            owned.delete(entry);
            resolve(result);
          },
        };
        owned.add(entry);
        host.open(entry);
      });
    },
    count: () => host.stack().length,
    dismiss() {
      const top = host.stack().at(-1);
      if (top) host.close(top);
    },
    dismissAll: host.dismissAll,
  };
}
