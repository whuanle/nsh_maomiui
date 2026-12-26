import { mount, signal, View } from "nsh";
import { Button, createI18n, EmptyState, I18nProvider, Skeleton } from "../src/framework";

mount(() => {
  const pending = signal(false);
  return (
    <I18nProvider value={createI18n({ locale: "zh-CN", messages: { "common.loading": "正在同步" } })}>
      <View>
        <EmptyState title="暂无记录" actionLabel="重试" loading={pending()} testID="results"
          onAction={() => pending.set(true)} />
        <Skeleton testID="placeholder" count={pending() ? 2 : 1} size={pending() ? 24 : 16} />
        <Button label="完成" onPress={() => pending.set(false)} />
      </View>
    </I18nProvider>
  );
});
