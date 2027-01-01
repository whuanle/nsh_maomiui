import * as css from "./KeyboardAvoidingView.css.ts";
import { signal } from "nsh";
import { KeyboardAvoidingView, Text, TextField, View, useI18n } from "maomi-ui";
import { ExampleCard, ExampleList, type ExampleProps } from "./ExampleCard";

export function KeyboardAvoidingViewExample(props: ExampleProps = {}) {
  const i18n = useI18n();
  const t = (zh: string, en: string) => i18n.locale().startsWith("zh") ? zh : en;
  const draft = signal("");
  return (
    <ExampleList testID="demo-KeyboardAvoidingView">
      <ExampleCard title={["编辑底部输入框", "Keep a bottom field accessible"]}>
        {/* @demo */}
        <View style={css.field}>
          <KeyboardAvoidingView>
            <View style={css.paper()}>
              <Text>{t("在软键盘设备上聚焦下方输入框，观察布局变化。", "On a device with a soft keyboard, focus the bottom field.")}</Text>
              <TextField testID="bottom-draft" maxLength={120} placeholder={t("填写回复", "Write a reply")} value={draft()} onChange={draft.set} />
              <Text>{draft().length} / 120</Text>
            </View>
          </KeyboardAvoidingView>
        </View>
        {props.footer?.("KeyboardAvoidingView")}
      </ExampleCard>
    </ExampleList>
  );
}
