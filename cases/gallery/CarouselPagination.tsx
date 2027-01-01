import * as css from "./CarouselPagination.css.ts";
import { signal } from "nsh";
import { Text, View, useI18n } from "maomi-ui";
import { Carousel, CarouselContent, CarouselItem, CarouselPagination, CarouselPaginationItem } from "maomi-ui/experimental";
import { ExampleCard, ExampleList, type ExampleProps } from "./ExampleCard";

export function CarouselPaginationExample(props: ExampleProps = {}) {
  const i18n = useI18n();
  const t = (zh: string, en: string) => i18n.locale().startsWith("zh") ? zh : en;
  const page = signal(0);
  const slides = [t("海岸", "Coast"), t("山谷", "Valley"), t("森林", "Forest")];
  return (
    <ExampleList testID="demo-CarouselPagination">
      <ExampleCard title={["页码条与滑动指示器", "Page controls with a sliding indicator"]}>
        {/* @demo */}
        <Carousel index={page()} looping onChange={({ index }) => page.set(index)}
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
          <CarouselPagination style={css.row} indicatorStyle={css.indicator()}>
            {slides.map((label, index) =>
              <CarouselPaginationItem index={index} testID={"page-" + index} accessibilityLabel={label}
                style={css.step()}>
                <Text>{index + 1}</Text>
              </CarouselPaginationItem>
            )}
          </CarouselPagination>
        </Carousel>
        <Text testID="slide-index">{page() + 1} / {slides.length}</Text>
        {props.footer?.("CarouselPagination")}
      </ExampleCard>
    </ExampleList>
  );
}
