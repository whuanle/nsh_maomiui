import * as css from "./NavStack.css.ts";
import { Button, Text, View, useI18n } from "maomi-ui";
import { canMount, createNavStack, NavStack, NavPage } from "maomi-ui/platform";
import { ExampleCard, ExampleList, type ExampleProps } from "./ExampleCard";

export function NavStackExample(props: ExampleProps = {}) {
  const i18n = useI18n();
  const t = (zh: string, en: string) => i18n.locale().startsWith("zh") ? zh : en;
  const stack = createNavStack(["home"]);
  return (
    <ExampleList testID="demo-NavStack">
      <ExampleCard title={["压入与返回页面", "Push and pop pages"]}>
        {/* @demo */}
        <If when={canMount("NavStack")} else={<Text>{t("当前宿主不支持导航栈", "Navigation is unavailable on this host")}</Text>}>
          <NavStack state={stack} testID="demo-stack" style={css.stage}>
            {route => <NavPage>
              <View style={css.paper()}>
                <Text variant="title">{route}</Text>
                <If when={route === "home"} else={<Button label={t("返回", "Back")} onPress={() => stack.pop()} />}>
                  <Button testID="push-detail" label={t("进入详情", "Open details")} onPress={() => stack.push("detail")} />
                </If>
              </View>
            </NavPage>}
          </NavStack>
        </If>
        {props.footer?.("NavStack")}
      </ExampleCard>
    </ExampleList>
  );
}
