import { colorScheme, mount, signal } from "nsh";
import {
  Button, ContextBridge, I18nProvider, RouterView, Text, TextField, ThemeProvider, View,
  captureContext, createContext, createI18n, createRouter, createThemeEnvironment, useContext,
  useFeedback, useI18n, useRouter, useWindowContext, type ComponentStyles,
} from "../src/framework";
import { canMount, useWindowOpener, WindowAdapter } from "../src/framework/platform";
import { ColorSwatch } from "../src/framework/experimental";
import { TextView } from "../src/extensions/text-view";

const Tenant = createContext<() => string>(() => "guest");
const base: ComponentStyles = {
  Button: { class: "h-[42px] bg-[#123456]", labelClass: "font-bold" },
  TextField: { class: "bg-[#ddeeff]" },
  Message: { class: "bg-[#112233]" },
};
const page: ComponentStyles = {
  Button: props => props.appearance === "secondary" ? undefined : {
    class: "bg-[#007aff] hover:bg-[#0060dd]", labelClass: "text-[#abcdff]",
  },
  Message: { class: "bg-[#654321]" },
  ColorSwatch: { class: "w-[55px] h-5" },
  TextView: { class: "bg-[#526678]" },
};

function Status() {
  const tenant = useContext(Tenant);
  const router = useRouter();
  const locale = useI18n();
  const win = useWindowContext();
  return <Text>{win?.id + "/" + tenant() + "/" + locale.locale() + "/" + router.current().name}</Text>;
}

function Details() {
  const openWindow = useWindowOpener();
  const snapshot = captureContext();
  const feedback = useFeedback();
  const show = signal(false);
  return <View>
    <Status />
    <Button testID="local" label="Local" onPress={() => show.set(!show())} />
    <Button label="Explicit" testID="explicit" class="bg-[#cc1122]" labelClass="text-[#ffffff]" />
    <Button label="Message" testID="secondary" appearance="secondary"
      onPress={() => feedback.message.info({ key: "sample", content: "Ready", duration: 0 })} />
    <TextField testID="draft" />
    <ColorSwatch testID="swatch" color="#007aff" />
    <TextView testID="extension" markdown="Example" />
    <If when={canMount("Window")}>
      <Button label="Detached" onPress={() => openWindow(() => <Status />,
        { id: "report", parent: "main", defaultSize: { width: 400, height: 260 } })} />
    </If>
    <WindowAdapter open={show()} onOpenChange={show.set} id="child" parent="main" defaultSize={{ width: 420, height: 300 }}>
      <Tenant.Provider value={() => "other"}>
        <Status />
        <ContextBridge snapshot={snapshot}>
          <Status />
          <Button label="Child" testID="child-button" />
        </ContextBridge>
      </Tenant.Provider>
    </WindowAdapter>
  </View>;
}

function Example() {
  const name = signal("Alice");
  const enabled = signal(true);
  const router = createRouter({ routes: { home: "/", details: "/details" }, initial: "/details" });
  const theme = createThemeEnvironment(() => ({
    appearance: "light", density: "standard", motion: "reduced", components: base,
  }));
  const compact = createThemeEnvironment(() => ({ appearance: "dark", density: "compact", motion: "reduced" }));
  return <ThemeProvider value={theme}>
    <Tenant.Provider value={name}>
      <I18nProvider value={createI18n({ locale: "en" })}>
        <WindowAdapter id="main">
          <View>
            <Text>{"Native " + colorScheme()}</Text>
            <Button label="Switch" testID="global" onPress={() => enabled.set(!enabled())} />
            <Button label="Rename" onPress={() => name.set("Bob")} />
            <Button label="Home" onPress={() => router.push("/")} />
            <RouterView router={router} pages={{
              home: () => <><Status /><Button label="Home button" testID="home" /></>,
              details: () => <ThemeProvider value={compact} components={enabled() ? page : {}}>
                <Details />
              </ThemeProvider>,
            }} />
          </View>
        </WindowAdapter>
      </I18nProvider>
    </Tenant.Provider>
  </ThemeProvider>;
}
mount(Example);
