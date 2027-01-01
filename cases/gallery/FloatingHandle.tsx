import * as css from "./FloatingHandle.css.ts";
import { signal } from "nsh";
import { Switch, Text, View, useI18n } from "maomi-ui";
import { FloatingWindow, FloatingHandle } from "maomi-ui/platform";
import { ExampleCard, ExampleList, type ExampleProps } from "./ExampleCard";

export function FloatingHandleExample(props: ExampleProps = {}) {
  const i18n = useI18n();
  const t = (zh: string, en: string) => i18n.locale().startsWith("zh") ? zh : en;
  const open = signal(false);
  const pinned = signal(false);
  return (
    <ExampleList testID="demo-FloatingHandle">
      <ExampleCard title={["拖动移动，点击切换状态", "Drag to move, click to toggle"]}>
        {/* @demo */}
        <View style={css.field}>
          <Switch label={t("显示悬浮手柄", "Show floating handle")} checked={open()} onChange={open.set} />
          <Text>{pinned() ? t("已标记", "Marked") : t("未标记", "Unmarked")}</Text>
          <FloatingWindow id="gallery-grip" title="Grip" open={open()} defaultSize={{ width: 176, height: 72 }}
            onOpenChange={event => open.set(event.open)} fallback={<Text>{t("需要桌面宿主", "Desktop host required")}</Text>}>
            <FloatingHandle testID="move-grip" label={t("拖动或点击", "Drag or click")} onPress={() => pinned.set(!pinned())}>
              <View style={css.center}><Text variant="title">{pinned() ? "⠿  ★" : "⠿  ☆"}</Text></View>
            </FloatingHandle>
          </FloatingWindow>
        </View>
        {props.footer?.("FloatingHandle")}
      </ExampleCard>
    </ExampleList>
  );
}
