import { cleanup, mount } from "nsh";
import { Button, Text, View } from "maomi-ui";
import { Window } from "maomi-ui/platform";
import { BrowserAddressBar, BrowserTabs, BrowserViewport, createBrowser } from "maomi-ui-webview/browser";

mount(() => {
  const browser = createBrowser();
  cleanup(browser.dispose);
  return <Window id="main" title="Browser">
    <BrowserTabs browser={browser} end={
      <Button label="+" accessibilityLabel="New tab" disabled={!browser.canAdd()} onPress={browser.newTab} />
    } />
    <View class="flex-row items-center gap-2 p-2">
      <Button label="Back" disabled={!browser.canBack()} onPress={browser.back} />
      <BrowserAddressBar browser={browser} placeholder="Enter URL" />
    </View>
    <BrowserViewport browser={browser} start={<Text color="default" testID="browser-start">New tab</Text>} />
  </Window>;
});
