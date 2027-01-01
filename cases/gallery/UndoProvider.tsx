import * as css from "./UndoProvider.css.ts";
import { signal } from "nsh";
import { Button, Text, UndoProvider, View, useI18n, useUndoManager } from "maomi-ui";
import { ExampleCard, ExampleList, type ExampleProps } from "./ExampleCard";

export function UndoProviderExample(props: ExampleProps = {}) {
  const i18n = useI18n();
  const t = (zh: string, en: string) => i18n.locale().startsWith("zh") ? zh : en;
  function Counter() {
    const history = useUndoManager();
    const value = signal(0);
    function increment() {
      const before = value();
      void history.execute({ label: "+1", execute: () => value.set(before + 1), undo: () => value.set(before) });
    }
    return <View style={css.row}>
      <Button testID="history-add" label="+1" onPress={increment} />
      <Button label={t("撤销", "Undo")} testID="history-undo" disabled={!history.canUndo()} onPress={() => void history.undo()} />
      <Button label={t("重做", "Redo")} testID="history-redo" disabled={!history.canRedo()} onPress={() => void history.redo()} />
      <Text testID="history-count">{String(value())}</Text>
    </View>;
  }
  return (
    <ExampleList testID="demo-UndoProvider">
      <ExampleCard title={["记录一次可撤回的修改", "Record a reversible edit"]}>
        {/* @demo */}
        <UndoProvider><Counter /></UndoProvider>
        {props.footer?.("UndoProvider")}
      </ExampleCard>
    </ExampleList>
  );
}
