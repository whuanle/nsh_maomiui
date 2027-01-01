import * as css from "./CarouselItem.css.ts";
import { signal } from "nsh";
import { Button, Text, View, useI18n } from "maomi-ui";
import { Carousel, CarouselContent, CarouselItem } from "maomi-ui/experimental";
import { ExampleCard, ExampleList, type ExampleProps } from "./ExampleCard";

export function CarouselItemExample(props: ExampleProps = {}) {
  const i18n = useI18n();
  const t = (zh: string, en: string) => i18n.locale().startsWith("zh") ? zh : en;
  const page = signal(0);
  const slides = [t("海岸", "Coast"), t("山谷", "Valley"), t("森林", "Forest")];
  const saved = signal<number[]>([]);
  return (
    <ExampleList testID="demo-CarouselItem">
      <ExampleCard title={["独立设置当前卡片的标记", "Mark slides individually"]}>
        {/* @demo */}
        <Carousel index={page()} looping onChange={({ index }) => page.set(index)}
          accessibilityLabel={t("相册", "Album")} style={css.gallery}>
          <CarouselContent style={css.slides}>
            {slides.map((label, index) => (
              <CarouselItem style={css.item} accessibilityLabel={label}>
                <View style={css.tile()}>
                  <Text variant="title">{label}</Text>
                  <Button size="small" label={saved().includes(index) ? "★" : "☆"} accessibilityLabel={t("收藏", "Favorite")}
                    onPress={() => saved.set(saved().includes(index) ? saved().filter(n => n !== index) : [...saved(), index])} />
                </View>
              </CarouselItem>
            ))}
          </CarouselContent>
          <View style={css.row}>
            <Button appearance="secondary" label={t("上一张", "Previous")} onPress={() => page.set((page() + 2) % 3)} />
            <Button testID="advance-slide" label={t("下一张", "Next")} onPress={() => page.set((page() + 1) % 3)} />
          </View>
        </Carousel>
        <Text testID="slide-index">{page() + 1} / {slides.length}</Text>
        {props.footer?.("CarouselItem")}
      </ExampleCard>
    </ExampleList>
  );
}
