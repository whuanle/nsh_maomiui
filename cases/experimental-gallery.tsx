import * as css from "./experimental-gallery.css.ts";
import { signal, Text, token, View, type JSX } from "nsh";
import { Button, Toggle, useI18n, useTheme } from "maomi-ui";
import { EmojiPicker } from "maomi-ui/emoji";
import {
  Carousel, CarouselContent, CarouselItem, CarouselNext, CarouselPagination, CarouselPaginationItem, CarouselPrevious,
  ColorArea, ColorEyeDropper, ColorField, ColorPicker, ColorSlider, ColorSwatch, DockArea, type DockAreaLayout,
} from "maomi-ui/experimental";

const presets = ["#177c70", "#536bcb", "#bf5035", "#d5951e", "#a158a8"];
const defaults = () => [{ color: presets[0], emoji: "🌿" }, { color: presets[1], emoji: "🎧" }, { color: presets[2], emoji: "☕" }];
const row = css.row;
const text = () => css.text();
const thumb = css.thumb;
const nav = () => ({ ...row, ...css.nav() });

function arrange(split: boolean): DockAreaLayout {
  return { center: { type: "split", axis: "horizontal", children: split
    ? [{ type: "tabs", panels: ["palette"] }, { type: "tabs", panels: ["emoji"] }]
    : [{ type: "tabs", panels: ["palette", "emoji"] }] } };
}

export function ExperimentalGallery(props: { footer?: (name: string) => JSX.Element } = {}) {
  const theme = useTheme();
  const lang = useI18n();
  const t = (zh: string, en: string) => lang.locale().startsWith("zh") ? zh : en;
  const titles = () => [t("在线", "Available"), t("专注", "Focusing"), t("稍后回来", "Away")];
  const descriptions = () => [t("欢迎随时联系", "Happy to chat"), t("只接收紧急消息", "Urgent messages only"), t("暂时离开工位", "Taking a break")];
  const cards = signal(defaults());
  const page = signal(0);
  const locked = signal(false);
  const narrow = signal(false);
  const panelHeight = props.footer ? 408 : 360;
  const layout = signal(arrange(true));
  const selected = () => cards()[page()];
  const update = (change: { emoji?: string; color?: string }) => {
    cards.update(list => list.map((card, index) => index === page() ? { ...card, ...change } : card));
  };
  const reset = () => {
    cards.set(defaults());
    page.set(0);
    locked.set(false);
    layout.set(arrange(!narrow()));
  };

  function Palette() {
    return (
      <>
        {/* @demo */}
        <ColorPicker value={selected().color} format="hex" disabled={locked()}
          style={css.colorPicker} onChange={({ formatted }) => update({ color: formatted })}>
          <ColorArea testID="lab-area" accessibilityLabel={t("饱和度和明度", "Saturation and brightness")}
            style={css.area} panelStyle={css.colorAreaPanel} fillThumb thumbStyle={thumb} />
          {(["hue", "alpha"] as const).map(channel => (
            <ColorSlider channel={channel} testID={"lab-" + channel}
              accessibilityLabel={channel === "hue" ? t("色相", "Hue") : t("不透明度", "Opacity")}
              style={css.colorSlider} trackStyle={css.colorSliderTrack} fillThumb thumbStyle={thumb} />
          ))}
          <View style={row}>
            <ColorField testID="lab-hex" format="hex" accessibilityLabel={t("十六进制色值", "Hex color")}
              class={css.foregroundClass} style={css.hex()} />
            <ColorEyeDropper testID="lab-pick" style={{ ...nav(), ...css.pick }} class={css.pickerDisabled}
              accessibilityLabel={t("屏幕取色", "Screen picker")}>
              <Text style={text()}>{t("屏幕取色", "Pick color")}</Text>
            </ColorEyeDropper>
          </View>
          <View style={row}>
            {presets.map((color, index) => (
              <ColorSwatch testID={"lab-preset-" + index} color={color} accessibilityLabel={color}
                style={css.colorSwatch}
                selectedStyle={css.colorSwatchSelected()} />
            ))}
          </View>
          <Text style={css.muted()}>
            {t("屏幕取色需要 macOS 或支持取色的浏览器。", "Screen sampling requires macOS or a compatible browser.")}
          </Text>
        </ColorPicker>
        {props.footer?.("ColorPicker")}
      </>
    );
  }

  function Emoji() {
    return (
      <>
        {/* @demo */}
        <EmojiPicker testID="lab-emoji" groups={["recent", "smileysEmotion", "animalsNature"]} emojiVersion="15.0" columns={6}
          groupLabels={{ recent: t("常用", "Favorites"), smileysEmotion: t("表情", "Faces"), animalsNature: t("自然", "Nature") }}
          recent={["🐱", "🎯", "💡", "🌿", "🎧", "☕"]} accessibilityLabel={t("选择表情", "Choose emoji")}
          placeholder={t("搜索表情，例如 cat", "Search emoji, e.g. cat")} style={css.emoji}
          searchStyle={{ ...text(), ...css.emojiPickerSearch() }}
          itemStyle={css.emojiPickerItem} groupStyle={{ ...text(), ...css.emojiPickerGroup }}
          empty={<Text style={text()}>{t("没有匹配的表情", "No matching emoji")}</Text>}
          onSelect={({ emoji }) => update({ emoji })} />
        {props.footer?.("EmojiPicker")}
      </>
    );
  }

  return (
    <View testID="experimental-gallery" style={css.gallery(theme)}
      onLayout={({ bounds }) => {
        const compact = bounds.size.width < 590;
        if (compact !== narrow()) {
          narrow.set(compact);
          layout.set(arrange(!compact));
        }
      }}>
      <View style={{ ...row, ...css.wrappedOptions }}>
        <Text style={css.heading()}>{t("状态卡片", "Status cards")}</Text>
        <Button size="small" appearance="secondary" testID="lab-reset" label={t("重置", "Reset")} onPress={reset} />
      </View>
      {/* @demo */}
      <Carousel testID="lab-carousel" index={page()} looping onChange={({ index }) => page.set(index)}
        accessibilityLabel={t("选择要编辑的状态", "Choose status to edit")} style={css.carousel}>
        <CarouselContent style={css.carouselContent}>
          {[0, 1, 2].map(i => (
            <CarouselItem style={css.carouselItem} accessibilityLabel={titles()[i]}>
              <View style={{ ...row, ...css.slide() }}>
                <View style={{ ...css.frame, backgroundColor: cards()[i].color }} />
                <Text style={css.emojiSize}>{cards()[i].emoji}</Text>
                <View style={css.content}>
                  <Text style={css.slideHeading()}>{titles()[i]}</Text>
                  <Text style={css.slideCaption()}>{descriptions()[i]}</Text>
                </View>
                <View style={{ ...css.rounded, backgroundColor: cards()[i].color }} />
              </View>
            </CarouselItem>
          ))}
        </CarouselContent>
        <View style={{ ...row, ...css.carouselControls }}>
          <CarouselPrevious testID="lab-prev" accessibilityLabel={t("上一张", "Previous")} style={{ ...nav(), ...css.prev }}>
            <Text style={text()}>←</Text>
          </CarouselPrevious>
          <CarouselPagination style={{ ...row }} indicatorStyle={css.carouselPaginationIndicator()}>
            {[0, 1, 2].map(i => (
              <CarouselPaginationItem index={i} testID={"lab-page-" + i} accessibilityLabel={titles()[i]}
                style={{ ...nav(), ...css.prev }} selectedStyle={css.carouselPaginationItemSelected()}>
                <Text style={text()}>{i + 1}</Text>
              </CarouselPaginationItem>
            ))}
          </CarouselPagination>
          <CarouselNext testID="lab-next" accessibilityLabel={t("下一张", "Next")} style={{ ...nav(), ...css.prev }}>
            <Text style={text()}>→</Text>
          </CarouselNext>
        </View>
      </Carousel>
      {props.footer?.("Carousel")}
      <View style={{ ...row, ...css.wrappedOptions }}>
        <Text testID="lab-value" style={text()}>{(page() + 1) + " / 3   ·   " + selected().emoji + "   " + selected().color}</Text>
        <View style={css.fill} />
        <Toggle testID="lab-lock" label={t("锁定颜色", "Lock color")} pressed={locked()} onPressedChange={locked.set} />
        <Button size="small" appearance="secondary" testID="lab-tabs" label={t("合并", "Tabs")} onPress={() => layout.set(arrange(false))} />
        <Button size="small" appearance="secondary" testID="lab-split" label={t("分栏", "Split")}
          disabled={narrow()} onPress={() => layout.set(arrange(true))} />
      </View>
      {/* @demo */}
      <DockArea testID="lab-dock" layout={layout()} onLayoutChange={event => layout.set(event.layout)}
        panels={[{ id: "palette", closable: false }, { id: "emoji", closable: false }]} style={{ height: panelHeight }}
        groupStyle={css.dockAreaGroup()}
        tabBarStyle={css.dockAreaTabBar()}
        tabStyle={css.dockAreaTab}
        handleStyle={css.dockAreaHandle()} handleAccessibilityLabel={t("调整分栏", "Resize panels")}
        renderTab={({ panel, active }) => (
          <Text testID={"lab-tab-" + panel} style={{ ...css.body, color: token(active ? "primary" : "foreground") }}>
            {panel === "palette" ? t("调色板", "Palette") : t("表情库", "Emoji")}
          </Text>
        )}
        renderPanel={({ id }) => id === "palette" ? <Palette /> : <Emoji />} />
      {props.footer?.("DockArea")}
    </View>
  );
}
