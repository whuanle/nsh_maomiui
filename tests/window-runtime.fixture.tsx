import { mount, signal, Text, View } from "nsh";
import {
  ApplicationProvider, createApplication, createServiceToken, useApplication, useService,
} from "../src/framework/shell/application-modules";
import { WindowManagerProvider, defineWindow, useWindowManager } from "../src/framework/shell/window-manager";
import { CustomWindow } from "../src/framework/shell/custom-window";
import { useWindowContext } from "../src/framework/shell/window-context";
import { createRouter, RouterView, useRouter } from "../src/framework/router";
import { createPlatformServices, PlatformServicesProvider } from "../src/framework/platform-services";
import { Button } from "../src/framework/ui/controls/controls";
import { useFeedback } from "../src/framework/ui/composites/feedback";

const Account = createServiceToken<number>("account");
const Workspace = createServiceToken<number>("workspace");
const Draft = createServiceToken<number>("draft");
const released = signal<string[]>([]);
const calls = signal<string[]>([]);
const saved = new Map<string, string>();
const platform = createPlatformServices({
  storage: {
    async getItem(key) {
      calls.update(list => [...list, "read-" + key]);
      return saved.get(key) ?? null;
    },
    async setItem(key, value) {
      calls.update(list => [...list, "write-" + key]);
      saved.set(key, value);
    },
    async removeItem(key) { saved.delete(key); },
  },
});

const dialog = defineWindow({
  name: "preview",
  render(handle) {
    const router = useRouter();
    return <View>
      <Text>{"preview of " + router.current().name}</Text>
      <Button label="Return" onPress={() => { void handle.close(); }} />
    </View>;
  },
});

const routes = { list: "/", details: "/details" };
const workspace = defineWindow<number>({
  name: "workspace",
  restore: (value): value is number => typeof value === "number",
  render(handle) {
    const app = useApplication();
    const router = createRouter({ routes, initial: "/" });
    return <View>
      <Text>{"order " + handle.params}</Text>
      <RouterView router={router} pages={app.pages} />
    </View>;
  },
});

function Page() {
  const id = useWindowContext()!.id;
  const manager = useWindowManager();
  const router = useRouter();
  const { message } = useFeedback();
  const account = useService(Account);
  const window = useService(Workspace);
  const draft = useService(Draft);
  return <View>
    <Text>{[id, router.current().name, account, window, draft].join("/")}</Text>
    <Button label={id + " notify"} onPress={() => message.info({ key: "status", duration: 0, content: id + " ready" })} />
    <Button label={id + " next"} onPress={() => router.push("/details")} />
    {id === "main" ? <View>
      <Button label="Open workspace" onPress={() => manager.open(workspace, 42)} />
      <Button label="Restore" onPress={() => { void manager.restoreSession("windows"); }} />
      <Text>{calls().join(",")}</Text>
      <Text>{"released " + released().join(",")}</Text>
    </View> : <View>
      <Button label="Preview" onPress={() => { void manager.openDialog(dialog, undefined); }} />
      <Button label="Save and close" onPress={async () => {
        await manager.saveSession("windows");
        await manager.close(id);
      }} />
    </View>}
  </View>;
}

function Content() {
  const app = useApplication();
  const main = useService(Workspace);
  return <WindowManagerProvider>
    <CustomWindow id="main" title="Orders">
      <Text>{"root window " + main}</Text>
      <RouterView router={app.router} pages={app.pages} />
    </CustomWindow>
  </WindowManagerProvider>;
}

mount(() => {
  let accounts = 0;
  let windows = 0;
  let drafts = 0;
  const app = createApplication({
    initial: "/",
    modules: [{
      name: "orders", routes, pages: { list: Page, details: Page },
      services: [
        Account.provide(() => ++accounts),
        Workspace.provide(() => ++windows, "window", id => released.update(list => [...list, "window-" + id])),
        Draft.provide(() => ++drafts, "page", id => released.update(list => [...list, "page-" + id])),
      ],
    }],
  });
  return (
    <PlatformServicesProvider services={platform}>
      <ApplicationProvider app={app}><Content /></ApplicationProvider>
    </PlatformServicesProvider>
  );
});
