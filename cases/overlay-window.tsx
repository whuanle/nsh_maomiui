import { platform, signal, Text, View } from "nsh";
import { Button, ContextMenu, createToastStore, Dialog, Menu, Popover, Sheet, ToastStack, useFeedback, useI18n } from "../src/framework";
import { canMount, usePlatformServices, WindowAdapter, type PlatformResult } from "../src/framework/platform";

export function OverlayWindowCase() {
  const i18n = useI18n();
  const { message, notify } = useFeedback();
  const { systemDialog } = usePlatformServices();
  const copy = (zh: string, en: string) => i18n.locale().startsWith("zh") ? zh : en;
  const confirmOpen = signal(false);
  const backgroundFocused = signal(false);
  const nested = signal(false);
  const sheet = signal(false);
  const closed = signal<{ name: string; reason: string } | null>(null);
  const closeLog = () => {
    const event = closed();
    if (!event) return i18n.t("case.noCloseEvent");
    if (event.name === "Dialog") return i18n.t("case.dialogClosed", { reason: event.reason });
    if (event.name === "Window") return i18n.t("case.windowClosed", { reason: event.reason });
    return event.name + " · " + event.reason;
  };
  const windowOpen = signal(false);
  const toasts = createToastStore();
  const confirmed = signal(0);
  const edited = signal(0);
  const undone = signal(0);
  const commands = () => [{ id: "edit", label: i18n.t("orders.edit") }];
  const select = (id: string) => {
    if (id === "edit") edited.update(n => n + 1);
  };
  // On mobile the same host "cancel" event can mean system Back.
  const describe = (reason: string) => reason === "cancel" && platform.desktop ? "escape (cancel)" : reason;
  const log = (name: string) => (open: boolean, reason: string) => {
    if (!open) closed.set({ name, reason: describe(reason) });
  };
  const showToast = () => toasts.show({
    tone: "success",
    title: i18n.t("case.toastSaved"),
    description: i18n.t("case.toastDescription"),
    actionLabel: i18n.t("case.undo"),
  });
  function recordDecision(result: PlatformResult<void>, accepted: string, cancelled: string) {
    const reason = result.ok ? accepted : result.reason === "cancelled" ? cancelled
      : copy("无法显示弹窗，操作已停止", "Dialog unavailable. Operation stopped.");
    closed.set({ name: "SystemDialog", reason });
  }
  async function showSystemAlert() {
    const result = await systemDialog.confirm({
      title: i18n.t("case.discardTitle"),
      description: i18n.t("case.discardDescription"),
      cancelLabel: i18n.t("common.keepEditing"),
      confirmLabel: i18n.t("common.discard"),
      destructive: true,
    });
    recordDecision(result, copy("已放弃草稿", "Draft discarded"), i18n.t("common.keepEditing"));
  }
  async function showSystemError() {
    const result = await systemDialog.error({
      title: copy("无法启动同步", "Cannot start sync"),
      description: copy("找不到数据目录。请检查目录设置后重新启动同步。",
        "Data folder not found. Check the folder settings before restarting sync."),
      confirmLabel: i18n.t("common.confirm"),
    });
    recordDecision(result, copy("已确认错误，同步已停止", "Error acknowledged. Sync stopped."),
      copy("未确认，同步已停止", "Not acknowledged. Sync stopped."));
  }

  return (
    <View testID="overlay-window-case" style={{ flex: 1, padding: 16, gap: 12 }}>
      <Text class="text-foreground" style={{ fontSize: 20, fontWeight: "600" }}>{i18n.t("case.overlayTitle")}</Text>
      <View
        testID={backgroundFocused() ? "background-focused" : "background-controls"}
        onFocusIn={() => backgroundFocused.set(true)}
        onFocusOut={() => backgroundFocused.set(false)}
        style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}
      >
        <Button testID="overlay-open-dialog" label={i18n.t("case.dialog")} accessibilityLabel={i18n.t("case.openDialog")} onPress={() => confirmOpen.set(true)} />
        <Button testID="overlay-sheet" label="Sheet" onPress={() => sheet.set(true)} />
        <Menu trigger={<Button testID="overlay-menu" label="Menu" />} items={commands()} onSelect={select} onOpenChange={log("Menu")} />
        <ContextMenu trigger={<Button testID="overlay-context" label="ContextMenu" />} items={commands()} onSelect={select} onOpenChange={log("ContextMenu")} />
        <Popover trigger={<Button testID="overlay-popover" label="Popover" />} onOpenChange={log("Popover")}>
          <Text class="text-foreground" testID="popover-content">{i18n.t("orders.inspector")}</Text>
        </Popover>
        <Button testID="overlay-toast" label={i18n.t("case.toast")} accessibilityLabel={i18n.t("case.showToast")} onPress={showToast} />
        <Button testID="overlay-message" label="Message" onPress={() => message.success({
          content: () => i18n.t("case.toastSaved"),
        })} />
        <Button testID="overlay-notify" label="Notify" onPress={() => notify.success({
          showProgress: true,
          title: () => copy("订单已归档", "Orders archived"),
          description: () => copy("已将 3 条订单移入归档。", "3 orders moved to the archive."),
          action: { text: () => i18n.t("case.undo"), onClick: () => {
            undone.update(n => n + 1);
            message.info({ content: () => copy("已撤销归档", "Archive undone") });
          } },
        })} />
        <Button testID="overlay-system-alert" label={i18n.t("case.alert")} accessibilityLabel={i18n.t("case.openAlert")} onPress={() => void showSystemAlert()} />
        <Button testID="overlay-system-error" label={copy("系统错误", "System error")} onPress={() => void showSystemError()} />
        <Button label={i18n.t("case.window")} accessibilityLabel={i18n.t("case.openWindow")}
          disabled={!canMount("Window")} onPress={() => windowOpen.set(true)} />
      </View>

      <Text class="text-foreground" testID="close-log" style={{ alignSelf: "flex-start" }}>{closeLog()}</Text>
      <Text class="text-foreground">{`confirm × ${confirmed()}`}</Text>
      <Text class="text-foreground">{`edit × ${edited()}`}</Text>
      <Text class="text-foreground">{`undo × ${undone()}`}</Text>

      <Dialog
        open={confirmOpen()}
        role="dialog"
        title={i18n.t("case.confirmTitle")}
        onConfirm={() => confirmed.update(n => n + 1)}
        onOpenChange={(open, reason) => {
          confirmOpen.set(open);
          log("Dialog")(open, reason);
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
      <If when={canMount("Window")}>
        <WindowAdapter
          id="inspector-case"
          kind="panel"
          parent="main"
          title={i18n.t("orders.inspector")}
          open={windowOpen()}
          onOpenChange={windowOpen.set}
          onClosed={reason => closed.set({ name: "Window", reason })}
          defaultSize={{ width: 360, height: 240 }}
        >
          <View style={{ flex: 1, padding: 16 }}>
            <Text class="text-foreground">{i18n.t("case.windowEnvironment")}</Text>
          </View>
        </WindowAdapter>
      </If>
      <ToastStack items={toasts.items()} onPauseChange={toasts.pause} onDismiss={toasts.dismiss} onAction={() => undone.update(n => n + 1)} />
    </View>
  );
}
