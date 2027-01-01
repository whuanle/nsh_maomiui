import * as css from "./EmojiPicker.css.ts";
import { signal } from "nsh";
import { Text, useI18n } from "maomi-ui";
import { EmojiPicker } from "maomi-ui/emoji";
import { ExampleCard, ExampleList, type ExampleProps } from "./ExampleCard";

export function EmojiPickerExample(props: ExampleProps = {}) {
  const i18n = useI18n();
  const t = (zh: string, en: string) => i18n.locale().startsWith("zh") ? zh : en;
  const recent = signal(["🐱", "🎯", "💡", "🌿", "🎧", "☕"]);
  return (
    <ExampleList testID="demo-EmojiPicker">
      <ExampleCard title={["搜索表情与最近使用", "Search and recent emoji"]}>
        {/* @demo */}
        <Text variant="title" testID="recent-emoji">{t("当前表情", "Current emoji")} · {recent()[0]}</Text>
        <EmojiPicker testID="emoji-picker" groups={["recent", "smileysEmotion", "animalsNature"]} columns={6} emojiVersion="15.0"
          groupLabels={{ recent: t("最近", "Recent"), smileysEmotion: t("表情", "Faces"), animalsNature: t("自然", "Nature") }}
          recent={recent()} accessibilityLabel={t("选择表情", "Choose emoji")} placeholder={t("搜索表情，例如 cat", "Search emoji, e.g. cat")}
          style={css.picker} searchStyle={css.search()} itemStyle={css.icon} groupStyle={css.heading()}
          onSelect={({ emoji }) => recent.set([emoji, ...recent().filter(value => value !== emoji)].slice(0, 6))} />
        {props.footer?.("EmojiPicker")}
      </ExampleCard>
    </ExampleList>
  );
}
