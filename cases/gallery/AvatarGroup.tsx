import * as css from "./AvatarGroup.css.ts";
import { signal } from "nsh";
import { AvatarGroup, Button, Switch, Text, View, useI18n } from "maomi-ui";
import { ExampleCard, ExampleList, type ExampleProps } from "./ExampleCard";

export function AvatarGroupExample(props: ExampleProps = {}) {
  const i18n = useI18n();
  const t = (zh: string, en: string) => i18n.locale().startsWith("zh") ? zh : en;
  const team = [
    { name: "Lin Chen" }, { name: "Yun Li" }, { name: "Wei He" },
    { name: "Ivy Wu" }, { name: "Bo Yu" },
  ];
  const expanded = signal(false);
  const overlap = signal(true);
  return (
    <ExampleList testID="demo-AvatarGroup">
      <ExampleCard title={["成员上限与溢出数量", "Limit and overflow"]}>
        {/* @demo */}
        <View style={css.row}>
          <AvatarGroup testID="team-avatars" items={team} max={expanded() ? team.length : 3} size={40} />
          <Button label={expanded() ? t("收起", "Collapse") : t("展开全部", "Show all")} onPress={() => expanded.set(!expanded())} />
        </View>
        {props.footer?.("AvatarGroup")}
      </ExampleCard>
      <ExampleCard title={["已加载成员与总数", "Known members and total"]}>
        {/* @demo */}
        <View style={css.row}>
          <AvatarGroup items={team} total={16} max={4} size={36} overlap={overlap() ? 10 : 0} shape="rounded" color="purple" />
          <Switch checked={overlap()} onChange={overlap.set} label={t("重叠排列", "Overlap")} />
          <Text style={css.note()}>{t("共 16 位成员", "16 members")}</Text>
        </View>
        {props.footer?.("AvatarGroupOverlap")}
      </ExampleCard>
    </ExampleList>
  );
}
