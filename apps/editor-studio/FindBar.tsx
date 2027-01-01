import * as css from "./FindBar.css.ts";
import { signal, View } from "nsh";
import { Button, FocusScope, Text, TextField, type FocusManager } from "maomi-ui";
import type { ToolbarLayout } from "./Tools";
import type { DocumentState, Translate } from "./Documents";

export const row = css.row;
const muted = () => css.muted();

export interface ToolbarProps {
  state: DocumentState;
  busy: boolean;
  t: Translate;
  error: (message: string) => void;
  full?: boolean;
  fontSize?: number;
  toolbar?: ToolbarLayout;
}

export function findState(props: ToolbarProps, update?: (query: string, replacement: string) => void) {
  const open = signal(false);
  const query = signal("");
  const replacement = signal("");
  const matches = signal(0);
  function sync() { update?.(open() ? query() : "", replacement()); }
  let scope: FocusManager | undefined;
  function toggle(value: boolean) {
    if (value && open()) { scope?.first(); return; }
    if (!value) scope = undefined;
    open.set(value);
    sync();
  }
  props.state.find = () => toggle(true);
  return {
    open, query, replacement, matches, toggle,
    mount(manager: FocusManager) { scope = manager; },
    changeQuery(value: string) { query.set(value); sync(); },
    changeReplacement(value: string) { replacement.set(value); sync(); },
  };
}

export function FindBar(props: {
  find: ReturnType<typeof findState>; t: Translate; busy: boolean;
  next: () => void; previous: () => void; replace: () => void; replaceAll: () => void;
}) {
  const { find, t } = props;
  return (
    <View style={row}>
      <View style={css.queryField}>
        <FocusScope managerRef={find.mount}>
          <TextField value={find.query()} onChange={find.changeQuery} testID="studio-query" autoFocus selectTextOnFocus
            accessibilityLabel={t("查找", "Find")} placeholder={t("查找", "Find")} onSubmit={props.next} />
        </FocusScope>
      </View>
      <Text testID="studio-matches" style={muted()}>{t("匹配 ", "Matches ") + find.matches()}</Text>
      <Button testID="studio-previous" label={t("上一处", "Previous")} appearance="secondary"
        disabled={props.busy || !find.matches()} onPress={props.previous} />
      <Button testID="studio-next" label={t("下一处", "Next")} appearance="secondary"
        disabled={props.busy || !find.matches()} onPress={props.next} />
      <View style={css.queryField}>
        <TextField value={find.replacement()} onChange={find.changeReplacement} testID="studio-replacement"
          accessibilityLabel={t("替换为", "Replace with")} placeholder={t("替换为", "Replace with")} />
      </View>
      <Button testID="studio-replace" label={t("替换", "Replace")} appearance="secondary"
        disabled={props.busy || !find.matches()} onPress={props.replace} />
      <Button testID="studio-replace-all" label={t("全部替换", "Replace all")}
        disabled={props.busy || !find.matches()} onPress={props.replaceAll} />
    </View>
  );
}
