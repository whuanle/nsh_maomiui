import * as css from "./browser.css.ts";
import { cleanup, signal } from "nsh";
import { Button, Text, useI18n, View } from "maomi-ui";
import { BrowserAddressBar, BrowserTabs, BrowserViewport, createBrowser } from "maomi-ui-webview/browser";

export function BrowserExample() {
  const i18n = useI18n();
  const t = (zh: string, en: string) => i18n.locale().startsWith("zh") ? zh : en;
  const browser = createBrowser();
  cleanup(browser.dispose);
  const warning = signal(false);
  function submit(value: string) {
    warning.set(!browser.navigate(value));
  }
  return <View testID="gallery-browser" class={css.frame}>
    <BrowserTabs browser={browser} class={css.tabs}
      end={<Button size="small" appearance="subtle" label="＋" testID="browser-create" disabled={!browser.canAdd()}
        accessibilityLabel={t("新建标签页", "New tab")} onPress={() => browser.newTab()} />} />
    <View class={css.toolbar}>
      <Button size="small" appearance="subtle" label="←" accessibilityLabel={t("后退", "Back")}
        disabled={!browser.canBack()} onPress={browser.back} />
      <Button size="small" appearance="subtle" label="→" accessibilityLabel={t("前进", "Forward")}
        disabled={!browser.canForward()} onPress={browser.forward} />
      <BrowserAddressBar browser={browser} testID="browser-address" onEdit={() => warning.set(false)} onSubmit={submit} />
      <Button size="small" label={t("前往", "Go")} onPress={() => submit(browser.address())} />
    </View>
    <If when={warning()}>
      <Text class={css.warning} color="danger">{t("请输入有效的网页地址。", "Enter a valid web address.")}</Text>
    </If>
    <BrowserViewport browser={browser} start={
      <View class={css.start}>
        <Text variant="title" color="default">{t("新建标签页", "New tab")}</Text>
        <Button label={t("打开 Python 文档", "Open Python docs")} appearance="secondary"
          onPress={() => submit("https://docs.python.org/3/")} />
      </View>
    } />
  </View>;
}
