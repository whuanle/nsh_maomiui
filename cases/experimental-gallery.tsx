import { signal, Text, token, View, type JSX } from "nsh";
import { Button, Toggle, typography, useI18n, useTheme } from "maomi-ui";
import { EmojiPicker } from "maomi-ui/emoji";
import {
  Carousel, CarouselContent, CarouselItem, CarouselNext, CarouselPagination, CarouselPaginationItem, CarouselPrevious,
  ColorArea, ColorEyeDropper, ColorField, ColorPicker, ColorSlider, ColorSwatch, DockArea, type DockAreaLayout,
} from "maomi-ui/experimental";

const presets = ["#177c70", "#536bcb", "#bf5035", "#d5951e", "#a158a8"];
const defaults = () => [{ color: presets[0], emoji: "🌿" }, { color: presets[1], emoji: "🎧" }, { color: presets[2], emoji: "☕" }];
const row = { flexDirection: "row", alignItems: "center", gap: 8 } as const;
const text = () => ({ ...typography.body, color: token("foreground") });
const thumb = { width: 16, height: 16, borderRadius: 8, borderWidth: 2, borderColor: "#ffffff" };
const nav = () => ({ ...row, justifyContent: "center" as const, height: 32, borderRadius: 6, backgroundColor: token("secondary") });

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
          style={{ padding: 14, gap: 9 }} onChange={({ formatted }) => update({ color: formatted })}>
          <ColorArea testID="lab-area" accessibilityLabel={t("饱和度和明度", "Saturation and brightness")}
            style={{ height: 96 }} panelStyle={{ borderRadius: 6 }} fillThumb thumbStyle={thumb} />
          {(["hue", "alpha"] as const).map(channel => (
            <ColorSlider channel={channel} testID={"lab-" + channel}
              accessibilityLabel={channel === "hue" ? t("色相", "Hue") : t("不透明度", "Opacity")}
              style={{ height: 20 }} trackStyle={{ height: 12, borderRadius: 6 }} fillThumb thumbStyle={thumb} />
          ))}
          <View style={row}>
            <ColorField testID="lab-hex" format="hex" accessibilityLabel={t("十六进制色值", "Hex color")}
              class="text-foreground" style={{ flex: 1, height: 34, paddingHorizontal: 8, borderWidth: 1,
                borderColor: token("border"), borderRadius: 6 }} />
            <ColorEyeDropper testID="lab-pick" style={{ ...nav(), paddingHorizontal: 10 }} class="disabled:opacity-40"
              accessibilityLabel={t("屏幕取色", "Screen picker")}>
              <Text style={text()}>{t("屏幕取色", "Pick color")}</Text>
            </ColorEyeDropper>
          </View>
          <View style={row}>
            {presets.map((color, index) => (
              <ColorSwatch testID={"lab-preset-" + index} color={color} accessibilityLabel={color}
                style={{ width: 29, height: 29, borderRadius: 7 }}
                selectedStyle={{ borderWidth: 3, borderColor: token("foreground") }} />
            ))}
          </View>
          <Text style={{ ...typography.caption, color: token("muted-foreground") }}>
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
          placeholder={t("搜索表情，例如 cat", "Search emoji, e.g. cat")} style={{ flex: 1, padding: 12, gap: 8 }}
          searchStyle={{ ...text(), paddingHorizontal: 8, height: 34, borderWidth: 1, borderColor: token("border"), borderRadius: 6 }}
          itemStyle={{ width: 36, height: 36, fontSize: 22 }} groupStyle={{ ...text(), height: 28 }}
          empty={<Text style={text()}>{t("没有匹配的表情", "No matching emoji")}</Text>}
          onSelect={({ emoji }) => update({ emoji })} />
        {props.footer?.("EmojiPicker")}
      </>
    );
  }

  return (
    <View testID="experimental-gallery" style={{ gap: theme.metrics.panel }}
      onLayout={({ bounds }) => {
        const compact = bounds.size.width < 590;
        if (compact !== narrow()) {
          narrow.set(compact);
          layout.set(arrange(!compact));
        }
      }}>
      <View style={{ ...row, flexWrap: "wrap" }}>
        <Text style={{ ...typography.heading, color: token("foreground"), flex: 1 }}>{t("状态卡片", "Status cards")}</Text>
        <Button size="small" appearance="secondary" testID="lab-reset" label={t("重置", "Reset")} onPress={reset} />
      </View>
      {/* @demo */}
      <Carousel testID="lab-carousel" index={page()} looping onChange={({ index }) => page.set(index)}
        accessibilityLabel={t("选择要编辑的状态", "Choose status to edit")} style={{ gap: 10 }}>
        <CarouselContent style={{ height: 92 }}>
          {[0, 1, 2].map(i => (
            <CarouselItem style={{ width: "100%" }} accessibilityLabel={titles()[i]}>
              <View style={{ ...row, flex: 1, gap: 14, backgroundColor: token("card"), overflow: "hidden",
                borderColor: token("border"), borderWidth: 1, borderRadius: 10 }}>
                <View style={{ width: 12, height: "100%", backgroundColor: cards()[i].color }} />
                <Text style={{ fontSize: 34 }}>{cards()[i].emoji}</Text>
                <View style={{ flex: 1, gap: 4 }}>
                  <Text style={{ ...typography.heading, color: token("foreground") }}>{titles()[i]}</Text>
                  <Text style={{ ...typography.body, color: token("muted-foreground") }}>{descriptions()[i]}</Text>
                </View>
                <View style={{ marginRight: 18, width: 48, height: 48, borderRadius: 24, backgroundColor: cards()[i].color }} />
              </View>
            </CarouselItem>
          ))}
        </CarouselContent>
        <View style={{ ...row, justifyContent: "center" }}>
          <CarouselPrevious testID="lab-prev" accessibilityLabel={t("上一张", "Previous")} style={{ ...nav(), width: 40 }}>
            <Text style={text()}>←</Text>
          </CarouselPrevious>
          <CarouselPagination style={{ ...row }} indicatorStyle={{ height: 2, bottom: -3, backgroundColor: token("primary") }}>
            {[0, 1, 2].map(i => (
              <CarouselPaginationItem index={i} testID={"lab-page-" + i} accessibilityLabel={titles()[i]}
                style={{ ...nav(), width: 40 }} selectedStyle={{ borderColor: token("primary"), borderWidth: 1 }}>
                <Text style={text()}>{i + 1}</Text>
              </CarouselPaginationItem>
            ))}
          </CarouselPagination>
          <CarouselNext testID="lab-next" accessibilityLabel={t("下一张", "Next")} style={{ ...nav(), width: 40 }}>
            <Text style={text()}>→</Text>
          </CarouselNext>
        </View>
      </Carousel>
      {props.footer?.("Carousel")}
      <View style={{ ...row, flexWrap: "wrap" }}>
        <Text testID="lab-value" style={text()}>{(page() + 1) + " / 3   ·   " + selected().emoji + "   " + selected().color}</Text>
        <View style={{ flex: 1 }} />
        <Toggle testID="lab-lock" label={t("锁定颜色", "Lock color")} pressed={locked()} onPressedChange={locked.set} />
        <Button size="small" appearance="secondary" testID="lab-tabs" label={t("合并", "Tabs")} onPress={() => layout.set(arrange(false))} />
        <Button size="small" appearance="secondary" testID="lab-split" label={t("分栏", "Split")}
          disabled={narrow()} onPress={() => layout.set(arrange(true))} />
      </View>
      {/* @demo */}
      <DockArea testID="lab-dock" layout={layout()} onLayoutChange={event => layout.set(event.layout)}
        panels={[{ id: "palette", closable: false }, { id: "emoji", closable: false }]} style={{ height: panelHeight }}
        groupStyle={{ backgroundColor: token("card"), borderWidth: 1, borderColor: token("border"), borderRadius: 8 }}
        tabBarStyle={{ height: 38, backgroundColor: token("secondary") }}
        tabStyle={{ width: 92, height: 38, alignItems: "center", justifyContent: "center" }}
        handleStyle={{ backgroundColor: token("border") }} handleAccessibilityLabel={t("调整分栏", "Resize panels")}
        renderTab={({ panel, active }) => (
          <Text testID={"lab-tab-" + panel} style={{ ...typography.body, color: token(active ? "primary" : "foreground") }}>
            {panel === "palette" ? t("调色板", "Palette") : t("表情库", "Emoji")}
          </Text>
        )}
        renderPanel={({ id }) => id === "palette" ? <Palette /> : <Emoji />} />
      {props.footer?.("DockArea")}
    </View>
  );
}
