import { cleanup, mount, signal } from "nsh";
import { Button, Progress, Text, TextField, View } from "maomi-ui";
import { Csv, CsvJob } from "app/csv";

const totals = await Csv.totals();

function ExportPanel() {
  const draft = signal("猫, UI, Rust");
  const done = signal(0);
  const total = signal(0);
  const status = signal("等待生成");
  const busy = signal(false);
  let current: CsvJob | undefined;

  cleanup(() => {
    current?.cancel();
    current = undefined;
  });

  async function start() {
    if (current) return;
    const rows = Csv.split(draft());
    const job = new CsvJob();
    current = job;
    busy.set(true);
    total.set(rows.length);
    done.set(0);
    status.set("正在生成");
    try {
      const report = await job.run(rows, count => {
        if (current === job) done.set(count);
      });
      if (current !== job) return;
      if (report) {
        done.set(report.rows);
        status.set("本次 " + report.rows + " 行，" + report.bytes + " 字节");
      } else {
        status.set("已取消");
      }
    } catch (error) {
      if (current === job) {
        status.set(error instanceof Error ? error.message : String(error));
      }
    } finally {
      if (current === job) {
        current = undefined;
        busy.set(false);
      }
      job.dispose();
    }
  }

  return (
    <View class="gap-3">
      <TextField testID="names" label="姓名，用逗号分隔" maxLength={200}
        value={draft()} onChange={draft.set} />
      <Progress label={"已处理 " + done() + " / " + total()}
        value={done()} max={Math.max(1, total())} />
      <View class="flex-row gap-2">
        <Button label="生成 CSV" loading={busy()} onPress={start} />
        <Button label="取消" variant="outlined" disabled={!busy()}
          onPress={() => current?.cancel()} />
      </View>
      <Text>{status()}</Text>
    </View>
  );
}

mount(() => {
  const visible = signal(true);
  return (
    <View class="flex-1 justify-center gap-4 p-6">
      <Text>{"累计成功 " + totals().batches + " 次"}</Text>
      <Button label={visible() ? "关闭面板" : "打开面板"} variant="outlined"
        onPress={() => visible.update(value => !value)} />
      {visible() ? <ExportPanel /> : null}
    </View>
  );
});
