import * as css from "./Badge.css.ts";
import { signal } from "nsh";
import { Badge, Button, Switch, Text, View, useI18n } from "maomi-ui";
import { ExampleCard, ExampleList, type ExampleProps } from "./ExampleCard";

export function BadgeExample(props: ExampleProps = {}) {
  const i18n = useI18n();
  const t = (zh: string, en: string) => i18n.locale().startsWith("zh") ? zh : en;
  const unread = signal(8);
  const online = signal(true);
  return (
    <ExampleList testID="demo-Badge">
      <ExampleCard title={["未读数、上限与归零", "Unread counts and overflow"]}>
        {/* @demo */}
        <View style={css.row}>
          <Text>{t("收件箱", "Inbox")}</Text>
          <Badge testID="badge-count" count={unread()} max={9} showZero color="danger" />
          <Button testID="badge-add" label="+1" onPress={() => unread.set(unread() + 1)} />
          <Button label={t("全部已读", "Mark all read")} appearance="secondary" onPress={() => unread.set(0)} />
          <Text testID="badge-unread" style={css.note()}>{t("未读", "Unread")} · {unread()}</Text>
        </View>
        {props.footer?.("Badge")}
      </ExampleCard>
      <ExampleCard title={["状态圆点与标签", "Status dots and labels"]}>
        {/* @demo */}
        <View style={css.row}>
          <Badge variant="dot" tone={online() ? "success" : "neutral"} />
          <Switch checked={online()} onChange={online.set} label={online() ? t("在线", "Online") : t("离线", "Offline")} />
          <Badge tone="success" label={t("通过", "Approved")} variant="filled" />
          <Badge tone="warning" label={t("待审核", "In review")} variant="outlined" />
          <Badge tone="danger" label={t("驳回", "Rejected")} variant="solid" />
        </View>
        {props.footer?.("BadgeTones")}
      </ExampleCard>
    </ExampleList>
  );
}
