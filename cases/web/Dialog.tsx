import { signal, Text, token, View } from "nsh";
import { Button, Dialog } from "../../src/framework";

export function DialogDemo() {
  const open = signal(false);
  const status = signal("草稿待发布");
  return (
    <View style={{ alignItems: "center", gap: 16 }}>
      <Text style={{ color: token("foreground") }}>{status()}</Text>
      <Button label="发布草稿" onPress={() => open.set(true)} />
      <Dialog title="确认发布？" description="此操作仅更新示例中的状态。"
        open={open()} onOpenChange={open.set} confirmLabel="确认发布" cancelLabel="取消"
        onConfirm={() => status.set("已发布")}
        onCancel={() => status.set("已取消发布")} />
    </View>
  );
}
