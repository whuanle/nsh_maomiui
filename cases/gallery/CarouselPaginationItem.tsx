import * as css from "./CarouselPaginationItem.css.ts";
import { signal } from "nsh";
import { Text, View, useI18n } from "maomi-ui";
import { Carousel, CarouselContent, CarouselItem, CarouselPagination, CarouselPaginationItem } from "maomi-ui/experimental";
import { ExampleCard, ExampleList, type ExampleProps } from "./ExampleCard";

export function CarouselPaginationItemExample(props: ExampleProps = {}) {
  const i18n = useI18n();
  const t = (zh: string, en: string) => i18n.locale().startsWith("zh") ? zh : en;
  const page = signal(0);
  const slides = [t("海岸", "Coast"), t("山谷", "Valley"), t("森林", "Forest")];
  return (
    <ExampleList testID="demo-CarouselPaginationItem">
      <ExampleCard title={["自定义每个页码的选中状态", "Highlight the selected page button"]}>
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
          <CarouselPagination style={css.row}>
            {slides.map((label, index) =>
              <CarouselPaginationItem index={index} testID={"page-" + index} accessibilityLabel={label}
                style={css.step()} selectedStyle={css.selected()}>
                <Text>{label}</Text>
              </CarouselPaginationItem>
            )}
          </CarouselPagination>
        </Carousel>
        <Text testID="slide-index">{page() + 1} / {slides.length}</Text>
        {props.footer?.("CarouselPaginationItem")}
      </ExampleCard>
    </ExampleList>
  );
}
