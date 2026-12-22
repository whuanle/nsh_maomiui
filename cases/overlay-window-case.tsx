import { cleanup, mount, signal, Text, View } from "nsh";
import { AlertDialog, Dialog, Toast, type ToastEntry, ToastManager, ToastStack } from "nsh/base";
import { Window } from "nsh/desktop";
import { useI18n } from "../src/framework/i18n";
import { ApplicationI18nProvider } from "../src/application/ApplicationI18n";

const toastManager = new ToastManager();
const toasts = signal<ToastEntry[]>([]);
let toastSequence = 0;
let toastTimer: ReturnType<typeof setInterval> | undefined;

function syncToasts() {
  toasts.set(toastManager.visible(3));
}

function startToastTimer() {
  toastTimer ??= setInterval(() => {
    const advanced = toastManager.advance(false);
    if (advanced.changed) syncToasts();
    if (toastManager.entries().length === 0 && toastTimer !== undefined) {
      clearInterval(toastTimer);
      toastTimer = undefined;
    }
  }, 50);
}

export function OverlayWindowCase() {
  const i18n = useI18n();
  const confirmOpen = signal(false);
  const closeLog = signal(i18n.t("case.noCloseEvent"));
  const windowOpen = signal(false);

  cleanup(() => {
    if (toastTimer !== undefined) clearInterval(toastTimer);
    toastManager.dismissAll();
  });

  const showToast = () => {
    const id = `case-toast-${++toastSequence}`;
    toastManager.push(id, { title: i18n.t("case.toastSaved"), description: i18n.t("case.toastDescription") }, { timeout: 4000 });
    syncToasts();
    startToastTimer();
  };

  const showSystemAlert = async () => {
    await AlertDialog.show({
      title: i18n.t("case.discardTitle"),
      description: i18n.t("case.discardDescription"),
      actions: [
        { label: i18n.t("common.keepEditing"), role: "cancel", id: "keep" },
        { label: i18n.t("common.discard"), role: "destructive", id: "discard" },
      ],
    });
  };

  return (
    <View testID="overlay-window-case" style={{ flex: 1, padding: 16, gap: 12 }}>
      <Text style={{ fontSize: 20, fontWeight: "600" }}>{i18n.t("case.overlayTitle")}</Text>

      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
        <View testID="overlay-open-dialog" role="button" accessibilityLabel={i18n.t("case.openDialog")} onPress={() => confirmOpen.set(true)} style={{ height: 32, justifyContent: "center", paddingHorizontal: 12, borderWidth: 1, borderRadius: 6 }}>
          <Text>{i18n.t("case.dialog")}</Text>
        </View>
        <View role="button" accessibilityLabel={i18n.t("case.showToast")} onPress={showToast} style={{ height: 32, justifyContent: "center", paddingHorizontal: 12, borderWidth: 1, borderRadius: 6 }}>
          <Text>{i18n.t("case.toast")}</Text>
        </View>
        <View role="button" accessibilityLabel={i18n.t("case.openAlert")} onPress={() => void showSystemAlert()} style={{ height: 32, justifyContent: "center", paddingHorizontal: 12, borderWidth: 1, borderRadius: 6 }}>
          <Text>{i18n.t("case.alert")}</Text>
        </View>
        <View role="button" accessibilityLabel={i18n.t("case.openWindow")} onPress={() => windowOpen.set(true)} style={{ height: 32, justifyContent: "center", paddingHorizontal: 12, borderWidth: 1, borderRadius: 6 }}>
          <Text>{i18n.t("case.window")}</Text>
        </View>
      </View>

      <Text testID="close-log">{closeLog()}</Text>

      <Dialog
        open={confirmOpen()}
        accessibilityLabel={i18n.t("case.confirmTitle")}
        onOpenChange={({ open, reason }: { open: boolean; reason: OpenChangeReason }) => {
          confirmOpen.set(open);
          closeLog.set(open ? i18n.t("case.dialogOpened") : i18n.t("case.dialogClosed", { reason }));
        }}
        style={{ margin: "auto", width: 360, maxWidth: "90%", padding: 16, borderRadius: 8 }}
      >
        <Text style={{ fontSize: 16, fontWeight: "600" }}>{i18n.t("case.confirmTitle")}</Text>
        <View style={{ flexDirection: "row", justifyContent: "flex-end", gap: 8, marginTop: 16 }}>
          <View role="button" accessibilityLabel={i18n.t("common.cancel")} onPress={() => confirmOpen.set(false)} style={{ height: 32, justifyContent: "center", paddingHorizontal: 12, borderWidth: 1, borderRadius: 6 }}>
            <Text>{i18n.t("common.cancel")}</Text>
          </View>
          <View role="button" accessibilityLabel={i18n.t("common.confirm")} onPress={() => confirmOpen.set(false)} style={{ height: 32, justifyContent: "center", paddingHorizontal: 12, borderWidth: 1, borderRadius: 6 }}>
            <Text>{i18n.t("common.confirm")}</Text>
          </View>
        </View>
      </Dialog>

      <Window
        id="inspector-case"
        kind="panel"
        parent="main"
        title={i18n.t("orders.inspector")}
        open={windowOpen()}
        onOpenChange={({ open, reason }) => {
          windowOpen.set(open);
          closeLog.set(open ? i18n.t("case.windowOpened") : i18n.t("case.windowClosed", { reason }));
        }}
        defaultSize={{ width: 360, height: 240 }}
      >
        <View style={{ flex: 1, padding: 16 }}>
          <Text>{i18n.t("case.windowEnvironment")}</Text>
        </View>
      </Window>

      <ToastStack
        placement="bottomRight"
        onCancel={() => {
          const newest = toasts().filter((entry) => entry.status !== "ending").at(-1);
          if (newest) toastManager.dismiss(newest.id);
          syncToasts();
        }}
      >
        <Each of={toasts()} key={(entry: ToastEntry) => entry.id}>
          {(entry) => {
            const content = () => toastManager.get(entry().id) as { title: string; description?: string };
            return (
              <Toast
                transitionStatus={entry().status}
                accessibilityLabel={[content().title, content().description].filter(Boolean).join(". ")}
                onDismissRequest={() => {
                  toastManager.dismiss(entry().id);
                  syncToasts();
                }}
              >
                <Text>{content().title}</Text>
              </Toast>
            );
          }}
        </Each>
      </ToastStack>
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

