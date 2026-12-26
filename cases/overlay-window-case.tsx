import { mount, platform, signal, Text, View } from "nsh";
import { AlertDialog } from "nsh/base";
import { Window } from "nsh/desktop";
import { Button, ContextMenu, createToastStore, Dialog, Menu, Popover, Sheet, ToastStack, useI18n, WindowAdapter } from "../src/framework";
import { ApplicationI18nProvider } from "../src/application/ApplicationI18n";

export function OverlayWindowCase() {
  const i18n = useI18n();
  const confirmOpen = signal(false);
  const backgroundFocused = signal(false);
  const nested = signal(false);
  const sheet = signal(false);
  const closeLog = signal(i18n.t("case.noCloseEvent"));
  const windowOpen = signal(false);
  const toasts = createToastStore();
  const confirmed = signal(0);
  const edited = signal(0);
  const undone = signal(0);
  const commands = [{ id: "edit", label: i18n.t("orders.edit") }];
  const select = (id: string) => {
    if (id === "edit") edited.update(n => n + 1);
  };
  // On mobile the same host "cancel" event can mean system Back.
  const describe = (reason: string) => reason === "cancel" && platform.desktop ? "escape (cancel)" : reason;
  const log = (name: string) => (open: boolean, reason: string) => {
    if (!open) closeLog.set(`${name} · ${describe(reason)}`);
  };
  const showToast = () => toasts.show({
    tone: "success",
    title: i18n.t("case.toastSaved"),
    description: i18n.t("case.toastDescription"),
    actionLabel: i18n.t("case.undo"),
  });
  const showSystemAlert = () => AlertDialog.show({
    title: i18n.t("case.discardTitle"),
    description: i18n.t("case.discardDescription"),
    actions: [
      { label: i18n.t("common.keepEditing"), role: "cancel", id: "keep" },
      { label: i18n.t("common.discard"), role: "destructive", id: "discard" },
    ],
  });

  return (
    <View testID="overlay-window-case" style={{ flex: 1, padding: 16, gap: 12 }}>
      <Text style={{ fontSize: 20, fontWeight: "600" }}>{i18n.t("case.overlayTitle")}</Text>
      <View
        testID={backgroundFocused() ? "background-focused" : "background-controls"}
        onFocusIn={() => backgroundFocused.set(true)}
        onFocusOut={() => backgroundFocused.set(false)}
        style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}
      >
        <Button testID="overlay-open-dialog" label={i18n.t("case.dialog")} accessibilityLabel={i18n.t("case.openDialog")} onPress={() => confirmOpen.set(true)} />
        <Button testID="overlay-sheet" label="Sheet" onPress={() => sheet.set(true)} />
        <Menu trigger={<Button testID="overlay-menu" label="Menu" />} items={commands} onSelect={select} onOpenChange={log("Menu")} />
        <ContextMenu trigger={<Button testID="overlay-context" label="ContextMenu" />} items={commands} onSelect={select} onOpenChange={log("ContextMenu")} />
        <Popover trigger={<Button testID="overlay-popover" label="Popover" />} onOpenChange={log("Popover")}>
          <Text testID="popover-content">{i18n.t("orders.inspector")}</Text>
        </Popover>
        <Button testID="overlay-toast" label={i18n.t("case.toast")} accessibilityLabel={i18n.t("case.showToast")} onPress={showToast} />
        <Button label={i18n.t("case.alert")} accessibilityLabel={i18n.t("case.openAlert")} onPress={() => void showSystemAlert()} />
        <Button label={i18n.t("case.window")} accessibilityLabel={i18n.t("case.openWindow")} onPress={() => windowOpen.set(true)} />
      </View>

      <Text testID="close-log" style={{ alignSelf: "flex-start" }}>{closeLog()}</Text>
      <Text>{`confirm × ${confirmed()}`}</Text>
      <Text>{`edit × ${edited()}`}</Text>
      <Text>{`undo × ${undone()}`}</Text>

      <Dialog
        open={confirmOpen()}
        role="dialog"
        title={i18n.t("case.confirmTitle")}
        onConfirm={() => confirmed.update(n => n + 1)}
        onOpenChange={(open, reason) => {
          confirmOpen.set(open);
          closeLog.set(i18n.t("case.dialogClosed", { reason: describe(reason) }));
        }}
      >
        <Button testID="nested-open" label={i18n.t("case.discardTitle")} onPress={() => nested.set(true)} />
        <Dialog role="alertdialog" title={i18n.t("case.discardTitle")} open={nested()} onOpenChange={nested.set}>
          <Button label={i18n.t("common.keepEditing")} onPress={() => nested.set(false)} />
        </Dialog>
      </Dialog>
      <Sheet title="Sheet" open={sheet()} onOpenChange={(open, reason) => {
        sheet.set(open);
        log("Sheet")(open, reason);
      }}>
        <Button testID="sheet-content" label={i18n.t("common.cancel")} onPress={() => {
          sheet.set(false);
          log("Sheet")(false, "cancelPress");
        }} />
      </Sheet>
      <WindowAdapter
        id="inspector-case"
        kind="panel"
        parent="main"
        title={i18n.t("orders.inspector")}
        open={windowOpen()}
        onOpenChange={windowOpen.set}
        onClosed={reason => closeLog.set(i18n.t("case.windowClosed", { reason }))}
        defaultSize={{ width: 360, height: 240 }}
      >
        <View style={{ flex: 1, padding: 16 }}>
          <Text>{i18n.t("case.windowEnvironment")}</Text>
        </View>
      </WindowAdapter>
      <ToastStack items={toasts.items()} onPauseChange={toasts.pause} onDismiss={toasts.dismiss} onAction={() => undone.update(n => n + 1)} />
    </View>
  );
}

mount(() => (
  <Window id="main">
    <ApplicationI18nProvider locale="zh-CN">
      <OverlayWindowCase />
    </ApplicationI18nProvider>
  </Window>
));

