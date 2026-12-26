import { Dialog, Text } from "maomi-ui";
import type { Order } from "./OrdersPage";

export function ShipDialog(props: {
  order: Order | null;
  operator: string;
  onShip: (id: string) => void;
  onClose: () => void;
}) {
  return (
    <Dialog role="dialog" title="确认发货" open={props.order !== null}
      confirmLabel="确认提交" cancelLabel="返回"
      onConfirm={() => { if (props.order) props.onShip(props.order.id); }}
      onOpenChange={open => { if (!open) props.onClose(); }}>
      <Text class="text-foreground">{`${props.operator} · ${props.order?.id} · ${props.order?.customer}`}</Text>
    </Dialog>
  );
}
