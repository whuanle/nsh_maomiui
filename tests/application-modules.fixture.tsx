import { mount, signal, Text, View } from "nsh";
import {
  ApplicationProvider, createApplication, createServiceToken, defineModule, useApplication, useService,
} from "../src/framework/shell/application-modules";
import { defineCommand, useCommands } from "../src/framework/commands";
import { Button } from "../src/framework/ui/controls/controls";
import { useI18n } from "../src/framework/ui/design/i18n";
import { RouterView } from "../src/framework/router";
import { WindowAdapter } from "../src/framework/shell/window-adapter";

const Shared = createServiceToken<string>("account");
const WindowId = createServiceToken<number>("workspace");
const PageId = createServiceToken<number>("page");
let windows = 0;
let pages = 0;
const loads = signal(0);
const released = signal(0);

function Page() {
  const title = useI18n();
  const workspace = useService(WindowId);
  const page = useService(PageId);
  return <Text>{title.t("title") + " · " + workspace + "/" + page}</Text>;
}

function Toolbar() {
  const app = useApplication();
  const commands = useCommands();
  const account = useService(Shared);
  const workspace = useService(WindowId);
  const item = () => commands.menuItems(app.menus[0].commands)[0];
  return (
    <View>
      <Text>{account + " · " + workspace + " · loads " + loads() + " · released " + released()}</Text>
      <Button label={item().label} onPress={() => commands.execute(item().id)} />
      <Button label="Home" onPress={() => app.router.push("/")} />
      <Button label="Translate" onPress={() => app.setLocale("en-US")} />
      <RouterView router={app.router} pages={app.pages} />
    </View>
  );
}

function App() {
  let attempts = 0;
  const settings = defineModule({
    name: "settings",
    routes: { settings: "/settings" },
    async loadPages() {
      attempts++;
      loads.set(attempts);
      if (attempts === 1) throw new Error("offline");
      return { settings: () => <Page /> };
    },
    commands: ({ router }) => [
      defineCommand({ id: "settings.open", label: "Settings", execute: () => router.push("/settings") }),
    ],
    menus: [{ id: "main", commands: ["settings.open"] }],
    locales: { "zh-CN": { title: "设置" }, "en-US": { title: "Preferences" } },
  });
  const app = createApplication({
    initial: "/",
    modules: [{
      name: "home", routes: { home: "/" }, pages: { home: () => <Text>Overview</Text> },
      services: [
        Shared.provide(() => "Ada"),
        WindowId.provide(() => ++windows, "window"),
        PageId.provide(() => ++pages, "page", () => released.update(n => n + 1)),
      ],
    }, settings],
    loading: () => <Text>Loading</Text>,
    loadError: (_, retry) => <Button label="Retry" onPress={retry} />,
  });
  return (
    <ApplicationProvider app={app}>
      <WindowAdapter id="main"><Toolbar /></WindowAdapter>
    </ApplicationProvider>
  );
}
mount(App);
