import * as css from "./FocusScope.css.ts";
import { signal } from "nsh";
import { Button, FocusScope, Text, View, useI18n } from "maomi-ui";
import { ExampleCard, ExampleList, type ExampleProps } from "./ExampleCard";

export function FocusScopeExample(props: ExampleProps = {}) {
  const i18n = useI18n();
  const t = (zh: string, en: string) => i18n.locale().startsWith("zh") ? zh : en;
  const last = signal("—");
  return (
    <ExampleList testID="demo-FocusScope">
      <ExampleCard title={["用方向键在按钮间移动", "Navigate using the arrow keys"]}>
        {/* @demo */}
        <View style={css.stack}>
          <Text>{t("先聚焦按钮，再按左右方向键和回车。", "Focus a button, use the arrow keys and press Enter.")}</Text>
          <FocusScope arrows="horizontal" testID="arrows">
            <View style={css.row}>
              {["A", "B", "C"].map(key => <Button label={key} focusId={"demo-" + key} onPress={() => last.set(key)} />)}
              <Text>{t("已选", "Selected")} · {last()}</Text>
            </View>
          </FocusScope>
        </View>
        {props.footer?.("FocusScope")}
      </ExampleCard>
    </ExampleList>
  );
}
