import * as css from "./RadioGroup.css.ts";
import { signal } from "nsh";
import { RadioGroup, Text, View, useI18n } from "maomi-ui";
import { ExampleCard, ExampleList, type ExampleProps } from "./ExampleCard";

export function RadioGroupExample(props: ExampleProps = {}) {
  const i18n = useI18n();
  const t = (zh: string, en: string) => i18n.locale().startsWith("zh") ? zh : en;
  const sort = signal("recent");
  const mode = signal("team");
  return (
    <ExampleList testID="demo-RadioGroup">
      <ExampleCard title={["横向排序选项", "Horizontal sorting options"]}>
        {/* @demo */}
        <View style={css.field}>
          <RadioGroup testID="sort-group" orientation="horizontal" value={sort()} onChange={sort.set} options={[
            { value: "recent", label: t("最新", "Newest") },
            { value: "oldest", label: t("最早", "Oldest") },
            { value: "name", label: t("名称", "Name") },
          ]} />
          <Text style={css.note()}>{sort() === "name" ? "A → Z" : sort() === "recent" ? "2026 → 2024" : "2024 → 2026"}</Text>
        </View>
        {props.footer?.("RadioGroup")}
      </ExampleCard>
      <ExampleCard title={["纵向权限与禁用选项", "Vertical permission choices"]}>
        {/* @demo */}
        <View style={css.field}>
          <RadioGroup orientation="vertical" value={mode()} onChange={mode.set} options={[
            { value: "private", label: t("仅自己", "Only me") },
            { value: "team", label: t("团队成员", "Team members") },
            { value: "anyone", label: t("所有访客（已禁用）", "All visitors (disabled)"), disabled: true },
          ]} />
        </View>
        {props.footer?.("RadioGroupAccess")}
      </ExampleCard>
    </ExampleList>
  );
}
