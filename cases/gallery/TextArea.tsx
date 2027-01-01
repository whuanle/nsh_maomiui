import * as css from "./TextArea.css.ts";
import { signal } from "nsh";
import { Button, Text, TextArea, View, useI18n } from "maomi-ui";
import { ExampleCard, ExampleList, type ExampleProps } from "./ExampleCard";

export function TextAreaExample(props: ExampleProps = {}) {
  const i18n = useI18n();
  const t = (zh: string, en: string) => i18n.locale().startsWith("zh") ? zh : en;
  const draft = signal("");
  const saved = signal("");
  return (
    <ExampleList testID="demo-TextArea">
      <ExampleCard title={["限制字数与提交备注", "Submit notes with a character limit"]}>
        {/* @demo */}
        <View style={css.field}>
          <TextArea testID="note" label={t("备注", "Notes")} placeholder={t("按 Shift+Enter 换行", "Shift+Enter for a new line")}
            rows={4} maxLength={120} showCount value={draft()} onChange={draft.set} submitBehavior="submit" onSubmit={saved.set} />
          <Button testID="save-note" label={t("保存备注", "Save notes")} disabled={!draft().trim()} onPress={() => saved.set(draft())} />
          <Text testID="saved-note" style={css.note()}>{saved() || t("尚未保存", "No notes saved")}</Text>
        </View>
        {props.footer?.("TextArea")}
      </ExampleCard>
    </ExampleList>
  );
}
