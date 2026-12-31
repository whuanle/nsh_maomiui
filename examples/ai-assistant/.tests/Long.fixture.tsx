import { mount, signal } from "nsh";
import { Button, View } from "maomi-ui";
import { ChatTimeline } from "maomi-ui-chat";
import type { Task } from "maomi-ui-chat/ai";

function LongConversation() {
  const data = { records: Array.from({ length: 300 }, (_, i) => ({ t: i, value: (i % 5) / 10 })) };
  function row(n: number) {
    const id = String(n);
    const task = signal<Task>({
      id, scope: "bench", surface: "dash", resource: "charts", threadId: "local", started: 0,
      prompt: "第 " + n + " 次核对仪表盘", status: "completed", receipts: [], runs: 1,
      parts: [
        { id: id + "a", kind: "tool", name: "读取样本", text: "done", data },
        { id: id + "b", kind: "display", name: "ui_show_code", text: "", data: {
          title: "复算错误率", code: "const rate = 100 * failed / requests;", language: "ts",
        } },
        { id: id + "c", kind: "text", text: "## 第 " + n + " 轮监控\n\n" +
          "在 **14 时** 达到错误率峰值。请先对照该时段的发布记录与慢请求记录，检查受影响的请求类型。".repeat(6) },
      ],
    });
    return { id, task };
  }
  const rows = Array.from({ length: 120 }, (_, i) => row(i + 1));
  const run = () => {
    const last = rows.at(-1)!.task;
    let i = 0;
    function tick() {
      i++;
      const task = last();
      const parts = task.parts.slice();
      const tail = parts.at(-1)!;
      parts[parts.length - 1] = { ...tail, text: tail.text + (i === 40 ? "\n\n已核验 120 轮" : " · " + i) };
      last.set({ ...task, status: i === 40 ? "completed" : "running", parts });
      if (i < 40) setTimeout(tick, 30);
    }
    tick();
  };
  return (
    <View class="flex-1 bg-background p-4">
      <ChatTimeline rows={rows} />
      <Button testID="more" label="继续生成" onPress={run} />
    </View>
  );
}
mount(() => <LongConversation />);
