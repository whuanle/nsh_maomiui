import * as css from "./CarouselContent.css.ts";
import { signal } from "nsh";
import { Button, Switch, Text, View, useI18n } from "maomi-ui";
import { Carousel, CarouselContent, CarouselItem } from "maomi-ui/experimental";
import { ExampleCard, ExampleList, type ExampleProps } from "./ExampleCard";

export function CarouselContentExample(props: ExampleProps = {}) {
  const i18n = useI18n();
  const t = (zh: string, en: string) => i18n.locale().startsWith("zh") ? zh : en;
  const page = signal(0);
  const slides = [t("海岸", "Coast"), t("山谷", "Valley"), t("森林", "Forest")];
  const tall = signal(false);
  return (
    <ExampleList testID="demo-CarouselContent">
      <ExampleCard title={["调整滑动区域高度", "Change the height of the slide area"]}>
        {/* @demo */}
        <Switch checked={tall()} onChange={tall.set} label={t("加高内容区", "Taller slides")} />
        <Carousel index={page()} looping onChange={({ index }) => page.set(index)}
          accessibilityLabel={t("相册", "Album")} style={css.gallery}>
          <CarouselContent style={tall() ? css.tall : css.slides}>
            {slides.map((label, index) => (
              <CarouselItem style={css.item} accessibilityLabel={label}>
                <View style={css.tile()}>
                  <Text variant="title">{label}</Text>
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
        {props.footer?.("CarouselContent")}
      </ExampleCard>
    </ExampleList>
  );
}
