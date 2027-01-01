import * as css from "./MasterDetail.css.ts";
import { signal } from "nsh";
import { Button, MasterDetail, Switch, Text, View, useI18n } from "maomi-ui";
import { ExampleCard, ExampleList, type ExampleProps } from "./ExampleCard";

export function MasterDetailExample(props: ExampleProps = {}) {
  const i18n = useI18n();
  const t = (zh: string, en: string) => i18n.locale().startsWith("zh") ? zh : en;
  const detail = signal(false);
  const selected = signal(1);
  const narrow = signal(false);
  return (
    <ExampleList testID="demo-MasterDetail">
      <ExampleCard title={["主列表与详情切换", "Select an item and return"]}>
        {/* @demo */}
        <Switch checked={narrow()} onChange={narrow.set} label={t("窄屏预览", "Compact preview")} />
        <MasterDetail breakpoint={460} masterWidth={160} gap={12} showDetail={detail()} style={narrow() ? css.narrow : css.wide}
          master={<View style={css.stack}>
            {[1, 2, 3].map(id => <Button label={"MO-104" + id} variant={selected() === id ? "solid" : "outlined"}
              onPress={() => { selected.set(id); detail.set(true); }} />)}
          </View>}
          detail={<View style={css.paper()}>
            <Text variant="subtitle">MO-104{selected()}</Text>
            <Text>{t("金额", "Amount")} · ¥{selected() * 250}</Text>
            <If when={detail()}><Button label={t("返回列表", "Back to list")} onPress={() => detail.set(false)} /></If>
          </View>} />
        {props.footer?.("MasterDetail")}
      </ExampleCard>
    </ExampleList>
  );
}
