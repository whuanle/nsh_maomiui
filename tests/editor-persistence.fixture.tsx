import { mount, signal, Text } from "nsh";
import { Button, type StateStorage } from "maomi-ui";
import { Window } from "maomi-ui/platform";
import { Workspace } from "../apps/editor-studio/Workspace";

// A user preference service may store its own shape. Make the first write fail.
mount(() => {
  let offline = true;
  let guard: () => Promise<boolean>;
  const saved = signal("");
  const storage: StateStorage = {
    async getItem(key) {
      if (key.endsWith(".note")) return JSON.stringify({ version: 1, value: { order: ["time", "bold"] } });
      return null;
    },
    async setItem(key, value) {
      if (key.endsWith(".source")) throw new Error("unavailable");
      if (offline) {
        offline = false;
        throw new Error("offline");
      }
      saved.set(key + "/" + JSON.parse(value).value.order.join(","));
    },
    async removeItem(key) { saved.set("removed " + key); },
  };
  return <Window id="main">
    <Workspace toolbarStorage={storage} onGuard={check => { guard = check; }} />
    <Button testID="verify-quit" label="退出检查" onPress={async () => saved.set(await guard() ? "允许退出" : "继续编辑")} />
    <Text testID="saved-profile">{saved()}</Text>
  </Window>;
});
