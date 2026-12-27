import { Clipboard, mount, signal, Text, View, type NotificationPress, type StorageChangeEvent } from "nsh";
import { Button, createLocalDataSource, DataGrid, FileUpload, ResizablePanel, ResizablePanelGroup,
  usePersistentState, type DataGridRef } from "../src/framework";
import { createPlatformServices, PlatformServicesProvider, useCapability, usePlatformServices } from "../src/framework/platform-services";
import { useDesktopNotifications } from "../src/framework/desktop-notifications";

let permission: "default" | "granted" = "default";
const calls = signal("");
const pressed = signal("");
const copied = signal("");
const saved = signal("");
const layoutWrites = signal(0);
let delayLayout = false;
let resumeLayout: (() => void) | undefined;
const picked = signal(0);
const listeners = new Set<(event: StorageChangeEvent) => void>();
let press: ((event: NotificationPress) => void) | undefined;
const record = (name: string) => calls.update(value => value + name + " ");

const services = createPlatformServices({
  notifications: {
    async permission() { record("check"); return permission; },
    async requestPermission() { record("ask"); permission = "granted"; return "granted"; },
    async show(message) { record("show-" + message.id); return true; },
    async close(id) { record("close-" + id); },
    on(event, listener) {
      record(event);
      press = listener;
      return () => { press = undefined; record("off"); };
    },
  },
  picker: {
    async pickFiles() {
      picked.update(n => n + 1);
      if (picked() === 1) return [];
      if (picked() === 2) throw { name: "AbortError" };
      if (picked() === 3) throw { code: "ERR_ACCESS_DENIED" };
      const file = new File(["new"], "new.txt");
      return [{ file, name: file.name, type: file.type, size: file.size, status: "read" }];
    },
    async pickImages() { return []; },
  },
  storage: {
    async getItem(key) { return key === "note" ? JSON.stringify({ version: 1, value: "loaded" }) : null; },
    async setItem(key, value) {
      if (delayLayout && key === "maomi.panels.v1.test") {
        const attempt = layoutWrites() + 1;
        layoutWrites.set(attempt);
        if (attempt === 1) await new Promise<void>(resolve => { resumeLayout = resolve; });
        if (attempt === 2) throw new Error("quota");
      }
      saved.set(key + "=" + value);
    },
    async removeItem(key) { saved.set("removed-" + key); },
    on(_, listener) {
      listeners.add(listener);
      return () => { listeners.delete(listener); };
    },
  },
  clipboard: {
    ...Clipboard,
    async readText() { return "Jane\tRome"; },
    async writeText(text) { copied.set(text); return "written"; },
  },
});

function Controls() {
  const platform = usePlatformServices();
  const feature = useCapability("notifications");
  const options = { onPress: (id: string) => pressed.set(id) };
  const notifications = useDesktopNotifications(options);
  const result = signal("");
  const note = usePersistentState("note", "");
  const errors = signal("");
  const data = createLocalDataSource({ key: "id", rows: [{ id: 1, name: "Alice", city: "London" }] });
  const edited = signal("");
  let grid: DataGridRef;
  let panels: { toggle(index: number): void };
  return (
    <View>
      <Text>{platform === services ? feature.status() : "wrong instance"}</Text>
      <Button label="Send" onPress={async () => result.set(await notifications.show({ id: "test", title: "Message" }))} />
      <Button label="Allow" onPress={async () => result.set(await notifications.requestPermission())} />
      <Button label="Close" onPress={() => { void notifications.close("test"); }} />
      <Button label="Press" onPress={() => {
        press?.({ id: "test" });
        options.onPress = id => pressed.set("updated-" + id);
      }} />
      <Text>{"result=" + result()}</Text>
      <Text>{"pressed=" + pressed()}</Text>
      <Text>{"note=" + note.value()}</Text>
      <Button label="Save" onPress={() => { note.set("draft"); void note.flush(); }} />
      <Button label="Sync" onPress={() => {
        for (const listener of listeners) listener({ key: "note", value: JSON.stringify({ version: 1, value: "synced" }) });
      }} />
      <ResizablePanelGroup persistKey="test" groupRef={ref => { panels = ref; }} style={{ height: 40 }}>
        <ResizablePanel defaultSize={90}><Text>Left</Text></ResizablePanel>
        <ResizablePanel><Text>Right</Text></ResizablePanel>
      </ResizablePanelGroup>
      <Button label="Toggle" onPress={() => panels.toggle(0)} />
      <Button label="Queue layout" onPress={() => {
        delayLayout = true;
        panels.toggle(0);
        panels.toggle(1);
        panels.toggle(0);
      }} />
      <Button label="Resume layout" onPress={() => resumeLayout?.()} />
      <Text>{"layout writes=" + layoutWrites()}</Text>
      <FileUpload testID="pick" defaultValue={[new File(["old"], "old.txt")]}
        onError={error => errors.set((error as { code: string }).code)} />
      <Text>{"picks=" + picked() + " error=" + (errors() || "none")}</Text>
      <DataGrid dataSource={data} rowHeader={false} gridRef={ref => { grid = ref; }}
        columns={[{ key: "name", width: 120 }, { key: "city", width: 120 }]} style={{ height: 110 }}
        editable={["name", "city"]} onEdit={changes => edited.set(changes.map(change => change.text).join(","))} />
      <Button label="Paste" onPress={() => { void grid.paste(); }} />
      <Button label="Copy" onPress={() => grid.copy()} />
      <Text>{"edited=" + edited()}</Text>
      <Text>{"copied=" + copied()}</Text>
    </View>
  );
}

mount(() => {
  const active = signal(true);
  return (
    <PlatformServicesProvider services={services}>
      <View>
        <Button label="Release" onPress={() => active.set(false)} />
        <Text>{calls().trim()}</Text>
        <Text>{saved()}</Text>
        <If when={active()}><Controls /></If>
      </View>
    </PlatformServicesProvider>
  );
});
