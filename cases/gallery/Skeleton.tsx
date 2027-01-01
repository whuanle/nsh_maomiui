import * as css from "./Skeleton.css.ts";
import { signal } from "nsh";
import { Avatar, Skeleton, Switch, Text, View, useI18n } from "maomi-ui";
import { ExampleCard, ExampleList, type ExampleProps } from "./ExampleCard";

export function SkeletonExample(props: ExampleProps = {}) {
  const i18n = useI18n();
  const t = (zh: string, en: string) => i18n.locale().startsWith("zh") ? zh : en;
  const loading = signal(true);
  const animated = signal(true);
  return (
    <ExampleList testID="demo-Skeleton">
      <ExampleCard title={["从占位切换到内容", "Switch between placeholder and content"]}>
        {/* @demo */}
        <View style={css.field}>
          <View style={css.profile}>
            <If when={loading()}>
              <Skeleton shape="circle" size={48} />
              <View style={css.bio}><Skeleton shape="text" widths={["50%", "90%"]} /></View>
            </If>
            <If when={!loading()}>
              <Avatar name="Lin Chen" size={48} />
              <View style={css.bio}>
                <Text>Lin Chen</Text>
                <Text style={css.note()}>{t("产品设计师", "Product designer")}</Text>
              </View>
            </If>
          </View>
          <Switch testID="skeleton-loading" checked={loading()} onChange={loading.set} label={t("正在加载", "Loading")} />
        </View>
        {props.footer?.("Skeleton")}
      </ExampleCard>
      <ExampleCard title={["卡片、列表与动画", "Card, rows and animation"]}>
        {/* @demo */}
        <View style={css.field}>
          <Skeleton shape="rect" size={56} animated={animated()} />
          <Skeleton shape="row" size={18} count={2} animated={animated()} />
          <Switch checked={animated()} onChange={animated.set} label={t("启用动画", "Animate")} />
        </View>
        {props.footer?.("SkeletonShapes")}
      </ExampleCard>
    </ExampleList>
  );
}
