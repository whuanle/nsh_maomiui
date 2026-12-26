import { cleanup, signal, Text, View } from "nsh";
import { Dialog } from "../framework/composites";
import { Window, type WindowCloseCause } from "nsh/desktop";
import { typography, useTheme } from "../framework/theme";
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
  return (
    <If when={props.open && props.order !== null}>
      <OrderEditorSession order={props.order!} onClose={props.onClose} />
    </If>
  );
}

function OrderEditorSession(props: Pick<OrderEditorWindowProps, "onClose"> & { order: OrderRow }) {
  // One owner per opening. Selection and locale changes must leave this draft intact.
  const { id, customer, status } = props.order;
  const i18n = useI18n();
  const theme = useTheme();
  const draftCustomer = signal(customer);
  const confirmOpen = signal(false);

  let settled = false;
  cleanup(() => { settled = true; });

  const closeResult = (result: OrderEditorResult | null, reason: WindowCloseCause = "close") => {
    if (settled) return;
    settled = true;
    props.onClose(reason, result);
  };

  return (
    <Window
      id="order-editor"
      kind="panel"
      activate
      parent="main"
      title={i18n.t("orders.edit")}
      open
      onOpenChange={({ open, reason }) => {
        if (!open) closeResult(null, reason);
      }}
      defaultSize={{ width: 460, height: 320 }}
      defaultPosition="parentCenter"
      restoreBounds
    >
      <View testID="order-editor-window" style={{ flex: 1, padding: theme.metrics.gutter, gap: 12, backgroundColor: theme.tokens.canvas }}>
        <Text style={{ ...typography.title, fontWeight: "600", color: theme.tokens.text }}>{i18n.t("orders.edit")}</Text>
        <TextField
          autoFocus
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
            onPress={() => closeResult({ id, customer: draftCustomer(), status })}
          />
        </View>
      </View>

      <Dialog
        open={confirmOpen()}
        role="alertdialog"
        title={i18n.t("orders.discardTitle")}
        description={i18n.t("orders.discardDescription")}
        onOpenChange={confirmOpen.set}
        cancelLabel={i18n.t("common.keepEditing")}
        confirmLabel={i18n.t("common.discard")}
        destructive
        onConfirm={() => closeResult(null)}
      />
    </Window>
  );
}
