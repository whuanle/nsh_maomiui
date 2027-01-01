import * as css from "./Checkbox.css.ts";
import { signal } from "nsh";
import { Checkbox, Text, View, useI18n } from "maomi-ui";
import { ExampleCard, ExampleList, type ExampleProps } from "./ExampleCard";

export function CheckboxExample(props: ExampleProps = {}) {
  const i18n = useI18n();
  const t = (zh: string, en: string) => i18n.locale().startsWith("zh") ? zh : en;
  const mail = signal(true);
  const push = signal(false);
  const enabled = signal(true);
  return (
    <ExampleList testID="demo-Checkbox">
      <ExampleCard title={["全选与半选", "Select all and mixed state"]}>
        {/* @demo */}
        <View style={css.stack}>
          <Checkbox testID="check-all" label={t("全部渠道", "All channels")}
            checked={mail() && push()} indeterminate={mail() !== push()}
            onChange={value => { mail.set(value); push.set(value); }} />
          <View style={css.row}>
            <Checkbox testID="check-mail" label={t("邮件", "Email")} checked={mail()} onChange={mail.set} />
            <Checkbox testID="check-push" label={t("推送", "Push")} checked={push()} onChange={push.set} />
            <Text testID="check-total" style={css.note()}>{Number(mail()) + Number(push())} / 2</Text>
          </View>
        </View>
        {props.footer?.("Checkbox")}
      </ExampleCard>
      <ExampleCard title={["尺寸与禁用状态", "Sizes and disabled state"]}>
        {/* @demo */}
        <View style={css.row}>
          <Checkbox size="small" label="Small" color="purple" checked={enabled()} onChange={enabled.set} />
          <Checkbox size="medium" label="Medium" checked={enabled()} onChange={enabled.set} />
          <Checkbox size="large" label="Large" color="cyan" checked={enabled()} onChange={enabled.set} />
          <Checkbox disabled label={t("锁定", "Locked")} checked={true} onChange={() => {}} />
        </View>
        {props.footer?.("CheckboxSizes")}
      </ExampleCard>
    </ExampleList>
  );
}
