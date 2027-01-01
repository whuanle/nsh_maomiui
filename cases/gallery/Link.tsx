import * as css from "./Link.css.ts";
import { signal } from "nsh";
import { Icon, Link, Switch, Text, View, useI18n } from "maomi-ui";
import { ExampleCard, ExampleList, type ExampleProps } from "./ExampleCard";

export function LinkExample(props: ExampleProps = {}) {
  const i18n = useI18n();
  const t = (zh: string, en: string) => i18n.locale().startsWith("zh") ? zh : en;
  const path = signal("/library");
  const underline = signal(true);
  return (
    <ExampleList testID="demo-Link">
      <ExampleCard title={["站内导航与当前位置", "In-app navigation"]}>
        {/* @demo */}
        <View style={css.stack}>
          <View style={css.row}>
            <Link testID="link-library" current={path() === "/library"} label={t("资料库", "Library")}
              href="/library" onPress={path.set} />
            <Icon glyph="›" size={16} />
            <Link testID="link-guides" current={path() === "/library/guides"} label={t("使用指南", "Guides")}
              href="/library/guides" onPress={path.set} />
            <Link label={t("尚未发布", "Unpublished")} href="/preview" disabled onPress={path.set} />
          </View>
          <Text testID="link-path" style={css.note()}>{path()}</Text>
        </View>
        {props.footer?.("Link")}
      </ExampleCard>
      <ExampleCard title={["下划线与外部链接", "Underlines and external links"]}>
        {/* @demo */}
        <View style={css.row}>
          <Switch testID="link-underline" checked={underline()} onChange={underline.set} label={t("显示下划线", "Underline")} />
          <Link label={t("在浏览器打开组件文档 ↗", "Open documentation in browser ↗")}
            href={t("https://docs.whuanle.cn/zh/nsh__maomiui/Link", "https://docs.whuanle.cn/en/nsh__maomiui/Link")}
            underline={underline()} openWith="system" />
        </View>
        {props.footer?.("LinkDecoration")}
      </ExampleCard>
    </ExampleList>
  );
}
