import * as css from "./FormField.css.ts";
import { signal } from "nsh";
import { Button, Form, FormField, NumberInput, Text, View, createForm, useI18n } from "maomi-ui";
import { ExampleCard, ExampleList, type ExampleProps } from "./ExampleCard";

export function FormFieldExample(props: ExampleProps = {}) {
  const i18n = useI18n();
  const t = (zh: string, en: string) => i18n.locale().startsWith("zh") ? zh : en;
  const form = createForm({ count: 0 });
  const accepted = signal<number | null>(null);
  return (
    <ExampleList testID="demo-FormField">
      <ExampleCard title={["字段校验与警告", "Field validation and warnings"]}>
        {/* @demo */}
        <View style={css.field}>
          <Form form={form} onFinish={values => accepted.set(Number(values.count))}>
            <View style={css.stack}>
              <FormField name="count" label={t("订购数量", "Quantity")} rules={[
                { required: true, message: t("请输入数量", "Quantity required") },
                { type: "integer", min: 1, max: 99, message: t("请输入 1 到 99 的整数", "Enter a whole number from 1 to 99") },
                { max: 20, warningOnly: true, message: t("超过 20 件将分批配送", "Over 20 items ship separately") },
              ]}>
                <NumberInput testID="order-quantity" />
              </FormField>
              <Button testID="validate-count" label={t("校验数量", "Validate quantity")} onPress={form.submit} />
              <Text>{t("已确认", "Accepted")} · {accepted() ?? "—"}</Text>
            </View>
          </Form>
        </View>
        {props.footer?.("FormField")}
      </ExampleCard>
    </ExampleList>
  );
}
