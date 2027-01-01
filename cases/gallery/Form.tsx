import * as css from "./Form.css.ts";
import { signal } from "nsh";
import { Button, Form, FormField, Switch, Text, TextField, View, createForm, useI18n } from "maomi-ui";
import { ExampleCard, ExampleList, type ExampleProps } from "./ExampleCard";

export function FormExample(props: ExampleProps = {}) {
  const i18n = useI18n();
  const t = (zh: string, en: string) => i18n.locale().startsWith("zh") ? zh : en;
  const form = createForm({ name: "", updates: true });
  const receipt = signal("");
  return (
    <ExampleList testID="demo-Form">
      <ExampleCard title={["提交与重置", "Submit and reset"]}>
        {/* @demo */}
        <View style={css.field}>
          <Form form={form} testID="signup" onFinish={values => receipt.set(values.name + " · " +
            (values.updates ? t("已订阅", "Subscribed") : t("未订阅", "Not subscribed")))}>
            <View style={css.stack}>
              <FormField name="name" label={t("姓名", "Name")} rules={[{ required: true, message: t("请输入姓名", "Enter a name") }]}>
                <TextField testID="signup-name" />
              </FormField>
              <FormField name="updates" label={t("订阅", "Subscription")}><Switch label={t("接收更新", "Receive updates")} /></FormField>
              <View style={css.row}>
                <Button testID="signup-submit" label={t("提交", "Submit")} onPress={form.submit} />
                <Button label={t("重置", "Reset")} appearance="secondary" onPress={() => { form.resetFields(); receipt.set(""); }} />
              </View>
              <Text testID="signup-receipt">{receipt() || "—"}</Text>
            </View>
          </Form>
        </View>
        {props.footer?.("Form")}
      </ExampleCard>
    </ExampleList>
  );
}
