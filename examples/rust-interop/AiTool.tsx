import { cleanup, mount, signal } from "nsh";
import { Button, Text, View } from "maomi-ui";
import { createAgentRuntime, objectSchema } from "maomi-ui-chat/ai";
import { CsvJob } from "app/csv";

// Both an application command and a model call can use this binding.
export function bindCsv(engine: ReturnType<typeof createAgentRuntime>) {
  return engine.bindSurface({
    scope: "csv-demo",
    surface: "csv-preview",
    resource: "local",
    revision: () => 0,
    tools: [
      {
        name: "fe_measure_csv",
        description: "Measure a CSV preview without saving files",
        effect: "read",
        parameters: objectSchema({
          rows: { type: "array", minItems: 1, maxItems: 20, items: { type: "string", maxLength: 200 } },
        }),
        async execute(args, context) {
          const job = new CsvJob();
          const rows = args.rows as string[];
          const cancel = () => job.cancel();
          context.signal.addEventListener("abort", cancel, { once: true });
          try {
            const report = await job.run(rows, (n) => context.progress(n / rows.length));
            if (report) return { ok: true, rows: report.rows, bytes: report.bytes };
            return { ok: false, rows: 0, bytes: 0 };
          } finally {
            context.signal.removeEventListener("abort", cancel);
            job.dispose();
          }
        },
      },
    ],
  });
}
mount(() => {
  const engine = createAgentRuntime();
  const page = bindCsv(engine);
  cleanup(() => {
    page.dispose();
    engine.dispose();
  });
  const status = signal("就绪");
  let cancel: (() => void) | undefined;
  const start = () => {
    if (cancel) return;
    const handle = engine.invoke(page.id, "fe_measure_csv", { rows: ["a", "猫"] });
    cancel = handle.cancel;
    handle.subscribe((task) =>
      status.set(
        task.status === "completed" ? "CSV " + String(task.receipts[0].result.bytes) + " 字节" : task.status
      )
    );
    void handle.done().then(() => {
      cancel = undefined;
    });
  };
  return (
    <View class="p-4 gap-3">
      <Text>{status()}</Text>
      <Button label="执行" onPress={start} />
      <Button label="取消" onPress={() => cancel?.()} />
    </View>
  );
});
