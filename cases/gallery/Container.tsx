import * as css from "./Container.css.ts";
import { signal } from "nsh";
import { Container, Switch, Text, useI18n } from "maomi-ui";
import { ExampleCard, ExampleList, type ExampleProps } from "./ExampleCard";

export function ContainerExample(props: ExampleProps = {}) {
  const i18n = useI18n();
  const t = (zh: string, en: string) => i18n.locale().startsWith("zh") ? zh : en;
  const narrow = signal(true);
  return (
    <ExampleList testID="demo-Container">
      <ExampleCard title={["限制内容的最大宽度", "Limit the content width"]}>
        {/* @demo */}
        <Switch label={t("限制阅读宽度", "Limit line length")} checked={narrow()} onChange={narrow.set} />
        <Container testID="reading-width" maxWidth={narrow() ? 320 : 680} style={css.paper()}>
          <Text variant="subtitle">{narrow() ? "320 px" : "680 px"}</Text>
          <Text>{t("缩放窗口或切换上面的开关，观察正文如何居中、换行并适应剩余空间。", "Resize the window or toggle the switch to see how the text wraps in a centered column.")}</Text>
        </Container>
        {props.footer?.("Container")}
      </ExampleCard>
    </ExampleList>
  );
}
