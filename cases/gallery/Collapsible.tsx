import * as css from "./Collapsible.css.ts";
import { signal } from "nsh";
import { Collapsible, Text, View, useI18n } from "maomi-ui";
import { ExampleCard, ExampleList, type ExampleProps } from "./ExampleCard";

export function CollapsibleExample(props: ExampleProps = {}) {
  const i18n = useI18n();
  const t = (zh: string, en: string) => i18n.locale().startsWith("zh") ? zh : en;
  const open = signal(false);
  return (
    <ExampleList testID="demo-Collapsible">
      <ExampleCard title={["展开配送详情", "Reveal delivery details"]}>
        {/* @demo */}
        <View style={css.field}>
          <Collapsible testID="delivery-details" open={open()} onOpenChange={open.set}
            trigger={open() ? t("收起配送详情", "Hide delivery details") : t("查看配送详情", "Show delivery details")}
            content={<View style={css.paper()}><Text>{t("已发货 · 预计明天送达", "Shipped · Due tomorrow")}</Text></View>} />
        </View>
        {props.footer?.("Collapsible")}
      </ExampleCard>
    </ExampleList>
  );
}
