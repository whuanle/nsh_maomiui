import { signal, Text, token, View } from "nsh";
import { Checkbox, Switch } from "../../src/framework";

export function SwitchDemo() {
  const enabled = signal(true);
  const email = signal(true);
  const desktop = signal(false);
  return (
    <View style={{ gap: 16 }}>
      <Switch label="接收订单通知" checked={enabled()} onChange={enabled.set} />
      <Checkbox label="邮件通知" checked={email()} disabled={!enabled()} onChange={email.set} />
      <Checkbox label="桌面通知" checked={desktop()} disabled={!enabled()} onChange={desktop.set} />
      <Text style={{ color: token("muted-foreground") }}>
        {enabled() ? "已启用渠道 · " + (Number(email()) + Number(desktop())) : "已暂停所有通知"}
      </Text>
    </View>
  );
}
