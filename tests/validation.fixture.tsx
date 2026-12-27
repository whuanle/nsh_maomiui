import { mount, signal, Text, View } from "nsh";
import { Window } from "nsh/desktop";
import { Button, Checkbox, createForm, Form, FormField, NumberInput, TextField } from "../src/framework";

mount(() => {
  const form = createForm();
  const status = signal("ready");
  const show = signal(true);
  const count = signal(0);
  const accepted = signal("");
  return (
    <Window id="main">
      <View style={{ gap: 8, padding: 16 }}>
        <Form form={form} initialValues={{ seats: 2 }}
          onFinish={values => status.set("saved " + [values.email, values.seats, values.ok].join("/"))}
          onFinishFailed={failure => status.set("failed " + failure.errorFields.map(item => item.name).join("/"))}>
          <FormField name="email" label="Email" description="Work address" validateTrigger="onBlur"
            rules={[{ required: true, message: "Missing email" }, { type: "email", message: "Bad email" }]}>
            <TextField testID="email" onChange={() => count.update(n => n + 1)} />
          </FormField>
          <NumberInput name="seats" testID="seats" rules={[{ type: "integer", min: 1, required: true, message: "Need seats" }]} />
          <Checkbox name="ok" label="Agree" testID="ok" rules={[{ enum: [true], message: "Check terms" }]} />
          <If when={show()}><TextField testID="extra" name="extra" rules={[{ required: true, warningOnly: true, message: "Optional note" }]} /></If>
          <Button label="Send" onPress={() => { void form.submit(); void form.submit(); }} />
          <Button label="Fill" onPress={() => form.setFieldsValue({ email: "a@b.cc", seats: 3 })} />
          <Button label="Reset" onPress={() => form.resetFields()} />
          <Button label="Hide" onPress={() => show.set(false)} />
        </Form>
        <Text>{status()}</Text>
        <Text>{"changes " + count()}</Text>
        <TextField testID="single" onSubmit={accepted.set} rules={[{ min: 3, message: "Short" }]} />
        <Text>{"accepted " + accepted()}</Text>
      </View>
    </Window>
  );
});
