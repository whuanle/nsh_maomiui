import { signal, Text, token, View } from "nsh";
import { Button, OtpInput } from "../../src/framework";

export function OtpInputDemo() {
  const code = signal("");
  const count = signal(0);
  return (
    <View style={{ gap: 18, alignItems: "center" }}>
      <Text style={{ color: token("foreground") }}>输入任意四位数字</Text>
      <OtpInput accessibilityLabel="四位验证码" length={4} groups={2}
        value={code()} validationType="numeric" onChange={code.set}
        onComplete={() => count.update(n => n + 1)} />
      <Text style={{ color: token("muted-foreground") }}>
        {"已输入 " + code().length + " 位 · 完成 " + count() + " 次"}
      </Text>
      <Button label="清空" appearance="secondary" onPress={() => code.set("")} />
    </View>
  );
}
