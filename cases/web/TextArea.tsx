import { signal, Text, token, View } from "nsh";
import { Button, TextArea } from "../../src/framework";

export function TextAreaDemo() {
  const draft = signal("");
  const saved = signal("");
  const save = () => saved.set(draft().trim());
  return (
    <View style={{ gap: 12 }}>
      <TextArea label="订单备注" placeholder="输入备注，按 Enter 保存" rows={3}
        value={draft()} onChange={draft.set} maxLength={32}
        submitBehavior="submit" onSubmit={save} />
      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
        <Text style={{ color: token("muted-foreground") }}>{draft().length + " / 32"}</Text>
        <Button label="保存备注" disabled={!draft().trim()} onPress={save} />
      </View>
      <Text style={{ color: token("foreground") }}>{"已保存 · " + (saved().replace(/\s+/g, " ") || "—")}</Text>
    </View>
  );
}
