import { signal, Text, View } from "nsh";
import { Dialog } from "nsh/base";
import { Window, type WindowCloseCause } from "nsh/desktop";
import { useI18n } from "../framework/i18n";
import { Button, TextField } from "../framework/controls";
import type { OrderRow } from "../domain/Order";

export interface OrderEditorResult {
  id: string;
  customer: string;
  status: OrderRow["status"];
}

export interface OrderEditorWindowProps {
  open: boolean;
  order: OrderRow | null;
  onClose: (reason: WindowCloseCause, result: OrderEditorResult | null) => void;
}

export function OrderEditorWindow(props: OrderEditorWindowProps) {
  const i18n = useI18n();
  const draftCustomer = signal(props.order?.customer ?? "");
  const confirmOpen = signal(false);

  const closeResult = (result: OrderEditorResult | null, reason: WindowCloseCause = "close") => {
    props.onClose(reason, result);
  };

  return (
    <Window
      id="order-editor"
      kind="panel"
      parent="main"
      title={i18n.t("orders.edit")}
      open={props.open}
      onOpenChange={({ open, reason }) => {
        if (!open) closeResult(null, reason);
      }}
      defaultSize={{ width: 460, height: 320 }}
      defaultPosition="parentCenter"
      restoreBounds
    >
      <View testID="order-editor-window" style={{ flex: 1, padding: 16, gap: 12 }}>
        <Text style={{ fontSize: 18, fontWeight: "600" }}>{i18n.t("orders.edit")}</Text>
        <TextField
          value={draftCustomer()}
          onChange={draftCustomer.set}
          label={i18n.t("orders.customer")}
          testID="order-editor-customer"
        />
        <View style={{ flexDirection: "row", justifyContent: "flex-end", gap: 8, marginTop: "auto" }}>
          <Button
            label={i18n.t("common.cancel")}
            appearance="secondary"
            onPress={() => confirmOpen.set(true)}
          />
          <Button
            label={i18n.t("common.save")}
            appearance="primary"
            disabled={!props.order}
            onPress={() => {
              if (!props.order) return;
              closeResult({ id: props.order.id, customer: draftCustomer(), status: props.order.status });
            }}
          />
        </View>
      </View>

      <Dialog
        open={confirmOpen()}
        role="alertdialog"
        accessibilityLabel={i18n.t("orders.discardTitle")}
        accessibilityDescription={i18n.t("orders.discardDescription")}
        onOpenChange={({ open, reason }) => {
          confirmOpen.set(open);
          if (!open && reason === "cancel") closeResult(null, "close");
        }}
        style={{ margin: "auto", width: 360, padding: 16, borderRadius: 8 }}
      >
        <Text style={{ fontSize: 16, fontWeight: "600" }}>{i18n.t("orders.discardTitle")}</Text>
        <Text style={{ marginTop: 8 }}>{i18n.t("orders.discardDescription")}</Text>
        <View style={{ flexDirection: "row", justifyContent: "flex-end", gap: 8, marginTop: 16 }}>
          <Button label={i18n.t("common.keepEditing")} appearance="secondary" onPress={() => confirmOpen.set(false)} />
          <Button label={i18n.t("common.discard")} appearance="danger" onPress={() => { confirmOpen.set(false); closeResult(null, "close"); }} />
        </View>
      </Dialog>
    </Window>
  );
}
