import { signal } from "nsh";
import { Button, Form, FormField, Switch, Text, TextField, View } from "maomi-ui";
import { Page } from "./Page";

export interface Settings {
  operator: string;
  compact: boolean;
}

export function SettingsPage(props: { saved: Settings; onSave: (settings: Settings) => void }) {
  const operator = signal(props.saved.operator);
  const compact = signal(props.saved.compact);
  const error = signal("");
  return (
    <Page title="发货设置">
      <Form accessibilityLabel="发货设置"
        validate={() => {
          error.set(operator().trim() ? "" : "请填写经办人");
          return !error();
        }}
        onSubmit={() => props.onSave({ operator: operator().trim(), compact: compact() })}
        children={({ submit, submitting }) => (
          <View style={{ gap: 16, maxWidth: 420 }}>
            <FormField label="经办人" description="保存后用于发货确认，离开此页会丢弃未保存的修改。"
              errorMessage={error()} children={binding => (
                <TextField {...binding} autoFocus testID="operator" value={operator()}
                  onChange={value => { operator.set(value); error.set(""); }} onSubmit={() => void submit()} />
              )} />
            <Switch label="紧凑布局" checked={compact()} onChange={compact.set} testID="compact" />
            <Button label="保存设置" testID="save" loading={submitting()} onPress={() => void submit()} />
            <Text class="text-foreground">{props.saved.operator ? `已保存 · ${props.saved.operator}` : "尚未设置经办人"}</Text>
          </View>
        )} />
    </Page>
  );
}
