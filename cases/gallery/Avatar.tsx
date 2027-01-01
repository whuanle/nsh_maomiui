import * as css from "./Avatar.css.ts";
import { signal } from "nsh";
import { Avatar, Icon, Switch, TextField, View, useI18n } from "maomi-ui";
import { ExampleCard, ExampleList, type ExampleProps } from "./ExampleCard";

export function AvatarExample(props: ExampleProps = {}) {
  const i18n = useI18n();
  const t = (zh: string, en: string) => i18n.locale().startsWith("zh") ? zh : en;
  const name = signal("Lin Chen");
  const square = signal(false);
  return (
    <ExampleList testID="demo-Avatar">
      <ExampleCard title={["根据姓名生成头像", "Initials from a name"]}>
        {/* @demo */}
        <View style={css.row}>
          <Avatar testID="profile-avatar" name={name()} size={52} color="purple" />
          <View style={css.field}>
            <TextField testID="profile-name" label={t("显示名称", "Display name")} value={name()} onChange={name.set} maxLength={32} />
          </View>
        </View>
        {props.footer?.("Avatar")}
      </ExampleCard>
      <ExampleCard title={["尺寸、形状与占位图标", "Sizes, shapes and fallback"]}>
        {/* @demo */}
        <View style={css.row}>
          {[28, 40, 56].map(size =>
            <Avatar name="Maomi UI" color="cyan" shape={square() ? "square" : "circle"} size={size} />
          )}
          <Avatar shape="rounded" size={48} accessibilityLabel={t("访客", "Guest")} fallback={<Icon glyph="★" size={22} />} />
          <Switch label={t("方形", "Square")} checked={square()} onChange={square.set} />
        </View>
        {props.footer?.("AvatarShapes")}
      </ExampleCard>
    </ExampleList>
  );
}
