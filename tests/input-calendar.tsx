import { mount, signal, Text, View } from "nsh";
import { Window } from "nsh/desktop";
import { Button, Calendar, DatePicker, TimeField } from "../src/framework";

mount(() => {
  const last = signal("");
  const block = signal(false);
  const blocked = (day: string) => day === "2026-12-14";
  const available = () => false;
  return (
    <Window id="main">
      <View style={{ padding: 16, gap: 16 }}>
        <Calendar defaultValue="2026-12-08" min={block() ? "2026-12-06" : undefined}
          disabledDate={block() ? blocked : available} onChange={(next) => last.set(String(next))} />
        <DatePicker testID="controlled-picker" value="2026-11-12" open={false}
          onOpenChange={(open) => last.set(String(open))} />
        <TimeField testID="seconds" defaultValue="07:08:09" precision="second" onChange={last.set} />
        <Button label="Block" onPress={() => block.set(!block())} />
        <Text>{"last " + last()}</Text>
      </View>
    </Window>
  );
});
