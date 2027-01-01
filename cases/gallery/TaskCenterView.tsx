import * as css from "./TaskCenterView.css.ts";
import { Button, TaskCenterView, View, useI18n, useTaskCenter } from "maomi-ui";
import { ExampleCard, ExampleList, type ExampleProps } from "./ExampleCard";

export function TaskCenterViewExample(props: ExampleProps = {}) {
  const i18n = useI18n();
  const t = (zh: string, en: string) => i18n.locale().startsWith("zh") ? zh : en;
  const center = useTaskCenter({ concurrency: 1 });
  let next = 0;
  function run() {
    center.run(t("导出文件 ", "Export file ") + ++next, async ({ signal, reportProgress }) => {
      for (let step = 1; step <= 10; step++) {
        await new Promise<void>(resolve => setTimeout(resolve, 300));
        if (signal.aborted) return;
        reportProgress(step * 10);
      }
    });
  }
  return (
    <ExampleList testID="demo-TaskCenterView">
      <ExampleCard title={["排队、进度和取消", "Queue work, report progress and cancel"]}>
        {/* @demo */}
        <View style={css.stack}>
          <Button testID="queue-export" label={t("模拟导出", "Simulate export")} onPress={run} />
          <TaskCenterView center={center} />
        </View>
        {props.footer?.("TaskCenterView")}
      </ExampleCard>
    </ExampleList>
  );
}
