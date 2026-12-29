import { mount, signal, Text, View } from "nsh";
import { Window } from "nsh/desktop";
import {
  Button, createForm, createI18n, FileUpload, Form, FormField, I18nProvider,
  Pagination, Select, Table, TextField, useI18n,
} from "../src/framework";

function Fields() {
  const i18n = useI18n();
  const form = createForm();
  const checks = signal(0);
  return <View style={{ gap: 8 }}>
    <Form form={form} validateTrigger="onSubmit">
      <FormField name="account" label={i18n.t("account")} required>
        <TextField />
      </FormField>
      <TextField name="email" testID="email" rules={[{ type: "email" }]} />
      <TextField name="code" rules={[{ validator: async () => {
        checks.update(n => n + 1);
        return "APP_ERROR";
      } }]} />
      <Button label="Submit" onPress={form.submit} />
    </Form>
    <Text>{"checks " + checks()}</Text>
    <FileUpload testID="pick" accept={["txt"]} />
    <Select items={[]} testID="options" searchable />
    <Table columns={[{ key: "id", title: "ID" }]} rows={[]} />
    <Pagination testID="pages" page={2} pageCount={3} onPageChange={() => {}}
      pageSize={10} onPageSizeChange={() => {}} />
  </View>;
}

mount(() => {
  const english = signal(false);
  const zh = createI18n({ locale: "zh-CN", messages: { account: "账号" } });
  const en = createI18n({ locale: "en-US", messages: { account: "Account" } });
  return <Window id="main">
    <I18nProvider value={english() ? en : zh}>
      <View style={{ padding: 12 }}>
        <Button label="Switch" onPress={() => english.set(!english())} />
        <Fields />
      </View>
    </I18nProvider>
  </Window>;
});
