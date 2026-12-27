import { mount, signal, Text, View } from "nsh";
import { Window } from "nsh/desktop";
import {
  Button, createForm, DatePicker, FileUpload, Form, FormField, OtpInput, Select, Slider, Switch,
  TextArea, TimeField, Toggle, ToggleGroup,
} from "../src/framework";

mount(() => {
  const form = createForm();
  const status = signal("");
  const options = [{ value: "a", label: "Alpha" }, { value: "b", label: "Beta" }];
  return (
    <Window id="main">
      <View style={{ padding: 12 }}>
        <Form form={form} validateTrigger="onSubmit"
          onFinishFailed={failure => status.set("fail " + failure.errorFields.map(field => field.name).join("/"))}
          onFinish={v => status.set("ok " + [v.kind, v.date, v.time, v.score, v.enabled, v.flag, v.tags, v.pin, v.note].join("/"))}>
          <Select name="kind" required items={[{ value: "a", title: "Alpha" }]} />
          <DatePicker name="date" required />
          <TimeField name="time" defaultValue="12:30" />
          <Slider name="score" defaultValue={5} />
          <Switch name="enabled" label="Enabled" testID="enabled" rules={[{ enum: [true] }]} />
          <Toggle name="flag" label="Flag" testID="flag" />
          <ToggleGroup name="tags" multiple options={options} required />
          <OtpInput name="pin" length={4} rules={[{ required: true, len: 4 }]} />
          <FormField name="note" label="Note" required><TextArea testID="note" /></FormField>
          <FileUpload name="files" rules={[{ required: true, warningOnly: true, message: "Attach receipts" }]} />
          <Button label="Check" onPress={form.submit} />
          <Button label="Load" onPress={() => form.setFieldsValue({ kind: "a", date: "2026-12-27", pin: "2345" })} />
        </Form>
        <Text>{status()}</Text>
      </View>
    </Window>
  );
});
