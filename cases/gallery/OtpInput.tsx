import * as css from "./OtpInput.css.ts";
import { signal } from "nsh";
import { Button, OtpInput, Text, View, useI18n } from "maomi-ui";
import { ExampleCard, ExampleList, type ExampleProps } from "./ExampleCard";

export function OtpInputExample(props: ExampleProps = {}) {
  const i18n = useI18n();
  const t = (zh: string, en: string) => i18n.locale().startsWith("zh") ? zh : en;
  const code = signal("");
  const submitted = signal(false);
  return (
    <ExampleList testID="demo-OtpInput">
      <ExampleCard title={["分组输入与完成回调", "Grouped code and completion"]}>
        {/* @demo */}
        <View style={css.field}>
          <OtpInput testID="otp" length={6} groups={3} value={code()} autoSubmit
            accessibilityLabel={t("六位验证码", "Six digit code")}
            onChange={value => { code.set(value); submitted.set(false); }} onSubmit={() => submitted.set(true)} />
          <Text testID="otp-state" style={css.note()}>{submitted() ? t("输入完成", "Complete") : code().length + " / 6"}</Text>
          <Button label={t("重新输入", "Clear code")} onPress={() => { code.set(""); submitted.set(false); }} />
        </View>
        {props.footer?.("OtpInput")}
      </ExampleCard>
    </ExampleList>
  );
}
