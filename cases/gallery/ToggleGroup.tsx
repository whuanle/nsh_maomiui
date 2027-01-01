import * as css from "./ToggleGroup.css.ts";
import { signal } from "nsh";
import { Text, ToggleGroup, View, useI18n } from "maomi-ui";
import { ExampleCard, ExampleList, type ExampleProps } from "./ExampleCard";

export function ToggleGroupExample(props: ExampleProps = {}) {
  const i18n = useI18n();
  const t = (zh: string, en: string) => i18n.locale().startsWith("zh") ? zh : en;
  const align = signal<"left" | "center" | "right">("left");
  const days = signal<string[]>(["Mon", "Wed"]);
  return (
    <ExampleList testID="demo-ToggleGroup">
      <ExampleCard title={["单选 · 段落对齐", "Single selection · alignment"]}>
        {/* @demo */}
        <View style={css.stack}>
          <ToggleGroup value={align()} allowDeselect={false} onValueChange={value => { if (value) align.set(value); }}
            options={[
              { value: "left", label: t("左对齐", "Left"), testID: "align-left" },
              { value: "center", label: t("居中", "Center"), testID: "align-center" },
              { value: "right", label: t("右对齐", "Right"), testID: "align-right" },
            ]} />
          <View style={css.preview()}>
            <Text testID="align-result" style={align() === "left" ? css.left : align() === "right" ? css.right : css.center}>
              {t("段落预览", "Paragraph preview")}
            </Text>
          </View>
        </View>
        {props.footer?.("ToggleGroup")}
      </ExampleCard>
      <ExampleCard title={["多选 · 每周提醒", "Multiple selection · reminders"]}>
        {/* @demo */}
        <View style={css.stack}>
          <ToggleGroup multiple value={days()} onValueChange={days.set} variant="outlined"
            options={["Mon", "Tue", "Wed", "Thu", "Fri"].map((value, i) => ({
              value, label: t("周" + "一二三四五"[i], value), testID: "weekday-" + value,
            }))} />
          <Text testID="weekday-count" style={css.note()}>{t("每周提醒天数", "Reminder days per week") + " · " + days().length}</Text>
        </View>
        {props.footer?.("ToggleGroupMultiple")}
      </ExampleCard>
    </ExampleList>
  );
}
