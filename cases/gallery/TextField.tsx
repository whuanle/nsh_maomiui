import * as css from "./TextField.css.ts";
import { signal } from "nsh";
import { Text, TextField, View, useI18n } from "maomi-ui";
import { ExampleCard, ExampleList, type ExampleProps } from "./ExampleCard";

export function TextFieldExample(props: ExampleProps = {}) {
  const i18n = useI18n();
  const t = (zh: string, en: string) => i18n.locale().startsWith("zh") ? zh : en;
  const name = signal("Maomi UI");
  const email = signal("demo@");
  const invalid = () => !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email());
  return (
    <ExampleList testID="demo-TextField">
      <ExampleCard title={["字数限制与选中内容", "Character limit and select on focus"]}>
        {/* @demo */}
        <View style={css.field}>
          <TextField testID="field-name" label={t("项目名", "Project name")} placeholder={t("输入名称", "Enter a name")}
            value={name()} onChange={name.set} maxLength={24} showCount selectTextOnFocus />
          <Text testID="field-preview" style={css.note()}>{t("预览", "Preview")} · {name()}</Text>
        </View>
        {props.footer?.("TextField")}
      </ExampleCard>
      <ExampleCard title={["实时校验与只读预览", "Live validation and read-only preview"]}>
        {/* @demo */}
        <View style={css.field}>
          <TextField testID="field-email" type="email" label={t("邮箱", "Email")} value={email()} onChange={email.set}
            invalid={invalid()} errorMessage={invalid() ? t("请补全邮箱地址", "Enter a complete email address") : undefined} />
          <TextField readOnly label={t("收件地址（只读）", "Recipient (read only)")} value={invalid() ? "" : email()} />
        </View>
        {props.footer?.("TextFieldValidation")}
      </ExampleCard>
    </ExampleList>
  );
}
