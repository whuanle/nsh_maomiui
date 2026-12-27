import { cleanup, mount, signal, Text, View } from "nsh";
import { Button, FeedbackProvider, useFeedback } from "maomi-ui";
import { Jobs } from "app/jobs";

function ExportPage() {
  const { dispatch, message } = useFeedback();
  const busy = signal(false);
  const status = signal("等待导出");
  let active = true;
  cleanup(() => {
    active = false;
    if (busy()) message.destroy("export");
  });
  async function run(rows: string[]) {
    if (busy()) return;
    busy.set(true);
    try {
      const count = await Jobs.export(rows, event => {
        if (!active) return;
        dispatch(event);
        if (event.level === "loading") status.set("Rust 正在处理 " + rows.length + " 条记录");
      });
      if (active) status.set("本次生成 " + count + " 条记录");
    } catch (error) {
      if (active) status.set(String(error));
    } finally {
      if (active) busy.set(false);
    }
  }
  return (
    <View style={{ flex: 1, alignItems: "center", justifyContent: "center", gap: 16 }}>
      <Text class="text-foreground">{status()}</Text>
      <Button label="生成 CSV" disabled={busy()} onPress={() => void run(["Alice", "Bob", "Carol"])} />
      <Button label="导出空列表" disabled={busy()} onPress={() => void run([])} />
    </View>
  );
}

mount(() => <FeedbackProvider><ExportPage /></FeedbackProvider>);
