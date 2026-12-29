import { AlertDialog, type AlertDialogAction, type AlertDialogModule } from "nsh/base";
import { invoke, type PlatformResult } from "./result";

export interface SystemErrorOptions {
  title: string;
  description: string;
  confirmLabel: string;
}

export interface SystemConfirmOptions extends SystemErrorOptions {
  cancelLabel: string;
  destructive?: boolean;
}

/** Requires a live host. Only the affirmative button can unblock the caller. */
export function createSystemDialog(adapter: AlertDialogModule = AlertDialog) {
  async function show(
    { title, description }: SystemErrorOptions, actions: AlertDialogAction[],
  ): Promise<PlatformResult<void>> {
    const result = await invoke(() => adapter.show({
      title, description, actions, presentation: "alert",
      closeOnEscape: false, closeOnBackdropPress: false,
    }));
    if (!result.ok) return result;
    if (result.value.action !== "confirm") return { ok: false, reason: "cancelled" };
    return { ok: true, value: undefined };
  }

  return {
    error(options: SystemErrorOptions) {
      return show(options, [{ id: "confirm", label: options.confirmLabel, role: "default" }]);
    },
    confirm(options: SystemConfirmOptions) {
      return show(options, [
        { id: "cancel", label: options.cancelLabel, role: "cancel" },
        { id: "confirm", label: options.confirmLabel, role: options.destructive ? "destructive" : "default" },
      ]);
    },
  };
}
