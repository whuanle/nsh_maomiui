import * as css from "./Progress.css.ts";
import { signal } from "nsh";
import { Button, Progress, Switch, View, useI18n } from "maomi-ui";
import { ExampleCard, ExampleList, type ExampleProps } from "./ExampleCard";

export function ProgressExample(props: ExampleProps = {}) {
  const i18n = useI18n();
  const t = (zh: string, en: string) => i18n.locale().startsWith("zh") ? zh : en;
  const amount = signal(40);
  const step = signal(2);
  const failed = signal(false);
  return (
    <ExampleList testID="demo-Progress">
      <ExampleCard title={["上传进度与完成状态", "Upload progress and completion"]}>
        {/* @demo */}
        <View style={css.field}>
          <Progress testID="upload-progress" value={amount()} max={100} showPercent label={t("上传", "Upload")}
            status={amount() === 100 ? "completed" : "running"} />
          <View style={css.row}>
            <Button testID="progress-advance" label="+20%" disabled={amount() === 100} onPress={() => amount.set(amount() + 20)} />
            <Button label={t("重置", "Reset")} appearance="secondary" onPress={() => amount.set(0)} />
          </View>
        </View>
        {props.footer?.("Progress")}
      </ExampleCard>
      <ExampleCard title={["分段进度与失败状态", "Step progress and errors"]}>
        {/* @demo */}
        <View style={css.field}>
          <Progress variant="steps" steps={5} max={5} value={step()} label={step() + " / 5"}
            status={failed() ? "failed" : step() === 5 ? "completed" : "running"} />
          <View style={css.row}>
            <Button label={step() === 5 ? t("重新开始", "Restart") : t("下一步", "Next step")}
              disabled={failed()} onPress={() => step.set(step() === 5 ? 0 : step() + 1)} />
            <Switch label={t("模拟失败", "Simulate failure")} checked={failed()} onChange={failed.set} />
          </View>
        </View>
        {props.footer?.("ProgressSteps")}
      </ExampleCard>
    </ExampleList>
  );
}
