import * as css from "./CarouselNext.css.ts";
import { signal } from "nsh";
import { Button, Text, View, useI18n } from "maomi-ui";
import { Carousel, CarouselContent, CarouselItem, CarouselNext } from "maomi-ui/experimental";
import { ExampleCard, ExampleList, type ExampleProps } from "./ExampleCard";

export function CarouselNextExample(props: ExampleProps = {}) {
  const i18n = useI18n();
  const t = (zh: string, en: string) => i18n.locale().startsWith("zh") ? zh : en;
  const page = signal(0);
  const slides = [t("海岸", "Coast"), t("山谷", "Valley"), t("森林", "Forest")];
  return (
    <ExampleList testID="demo-CarouselNext">
      <ExampleCard title={["切到下一张并在末尾停止", "Stop on the last slide"]}>
        {/* @demo */}
        <Carousel index={page()} onChange={({ index }) => page.set(index)}
          accessibilityLabel={t("相册", "Album")} style={css.gallery}>
          <CarouselContent style={css.slides}>
            {slides.map((label, index) => (
              <CarouselItem style={css.item} accessibilityLabel={label}>
                <View style={css.tile()}>
                  <Text variant="title">{label}</Text>
                </View>
              </CarouselItem>
            ))}
          </CarouselContent>
          <View style={css.row}>
            <CarouselNext testID="slide-control" style={css.step()} accessibilityLabel={t("下一张", "Next")}>
              <Text>{t("下一张 →", "Next →")}</Text>
            </CarouselNext>
            <Button label={t("复位", "Reset")} variant="text" onPress={() => page.set(0)} />
          </View>
        </Carousel>
        <Text testID="slide-index">{page() + 1} / {slides.length}</Text>
        {props.footer?.("CarouselNext")}
      </ExampleCard>
    </ExampleList>
  );
}
