import * as css from "./NavPage.css.ts";
import { signal } from "nsh";
import { Text, TextField, View, useI18n } from "maomi-ui";
import { canMount, createNavStack, NavStack, NavPage } from "maomi-ui/platform";
import { ExampleCard, ExampleList, type ExampleProps } from "./ExampleCard";

export function NavPageExample(props: ExampleProps = {}) {
  const i18n = useI18n();
  const t = (zh: string, en: string) => i18n.locale().startsWith("zh") ? zh : en;
  const stack = createNavStack(["notes"]);
  const title = signal("Draft");
  return (
    <ExampleList testID="demo-NavPage">
      <ExampleCard title={["自定义页头与正文", "Custom header and content"]}>
        {/* @demo */}
        <If when={canMount("NavStack")} else={<Text>{t("当前宿主不支持原生导航", "Native navigation unavailable")}</Text>}>
          <NavStack state={stack} style={css.stage}>
            {() => <NavPage testID="notes-page" header={<View style={css.paper()}><Text variant="subtitle">{title()}</Text></View>}>
              <View style={css.center}>
                <TextField testID="nav-title" label={t("更改页头标题", "Edit header title")} value={title()} onChange={title.set} />
              </View>
            </NavPage>}
          </NavStack>
        </If>
        {props.footer?.("NavPage")}
      </ExampleCard>
    </ExampleList>
  );
}
