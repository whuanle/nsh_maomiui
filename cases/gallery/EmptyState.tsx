import * as css from "./EmptyState.css.ts";
import { signal } from "nsh";
import { Button, EmptyState, Icon, Switch, Text, View, useI18n } from "maomi-ui";
import { ExampleCard, ExampleList, type ExampleProps } from "./ExampleCard";

export function EmptyStateExample(props: ExampleProps = {}) {
  const i18n = useI18n();
  const t = (zh: string, en: string) => i18n.locale().startsWith("zh") ? zh : en;
  const empty = signal(true);
  const busy = signal(false);
  return (
    <ExampleList testID="demo-EmptyState">
      <ExampleCard title={["空列表与新建操作", "Create the first item"]}>
        {/* @demo */}
        <View style={css.field}>
          <If when={empty()}>
            <EmptyState testID="empty-projects" variant="outlined" title={t("暂无项目", "No projects")}
              description={t("创建第一个项目后，这里会显示项目列表。", "Create your first project to see it here.")}
              actionLabel={t("新建项目", "Create project")} onAction={() => empty.set(false)} />
          </If>
          <If when={!empty()}>
            <View style={css.paper()}>
              <Text testID="new-project">{t("未命名项目", "Untitled project")}</Text>
              <Button label={t("清空列表", "Clear list")} onPress={() => empty.set(true)} />
            </View>
          </If>
        </View>
        {props.footer?.("EmptyState")}
      </ExampleCard>
      <ExampleCard title={["搜索空结果与加载", "No matches and loading"]}>
        {/* @demo */}
        <View style={css.field}>
          <EmptyState title={t("没有匹配的文件", "No matching files")} variant="filled" loading={busy()}
            icon={<Icon glyph="⌕" size={28} tone="primary" />} actionLabel={t("重新搜索", "Search again")} onAction={() => busy.set(true)} />
          <Switch label={t("正在搜索", "Searching")} checked={busy()} onChange={busy.set} />
        </View>
        {props.footer?.("EmptyStateLoading")}
      </ExampleCard>
    </ExampleList>
  );
}
