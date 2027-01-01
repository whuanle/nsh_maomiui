import * as css from "./Pagination.css.ts";
import { signal } from "nsh";
import { Button, Pagination, Text, View, useI18n } from "maomi-ui";
import { ExampleCard, ExampleList, type ExampleProps } from "./ExampleCard";

export function PaginationExample(props: ExampleProps = {}) {
  const i18n = useI18n();
  const t = (zh: string, en: string) => i18n.locale().startsWith("zh") ? zh : en;
  const page = signal(1);
  const perPage = signal(10);
  const total = 86;
  const current = signal(3);
  return (
    <ExampleList testID="demo-Pagination">
      <ExampleCard title={["页码与每页条数", "Pages and page size"]}>
        {/* @demo */}
        <View style={css.stack}>
          <Text testID="page-range" style={css.note()}>
            {1 + (page() - 1) * perPage()}–{Math.min(page() * perPage(), total)} / {total}
          </Text>
          <Pagination testID="records" page={page()} pageCount={Math.ceil(total / perPage())}
            pageSize={perPage()} pageSizes={[10, 20, 50]} visiblePages={5} onPageChange={page.set}
            onPageSizeChange={size => { perPage.set(size); page.set(1); }} />
        </View>
        {props.footer?.("Pagination")}
      </ExampleCard>
      <ExampleCard title={["紧凑翻页", "Compact controls"]}>
        {/* @demo */}
        <View style={css.row}>
          <Pagination testID="mini-pages" compact color="purple" size="small"
            page={current()} pageCount={12} onPageChange={current.set} />
          <Button appearance="secondary" size="small" label={t("回到首页", "First page")} onPress={() => current.set(1)} />
        </View>
        {props.footer?.("PaginationCompact")}
      </ExampleCard>
    </ExampleList>
  );
}
