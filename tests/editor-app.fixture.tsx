import { mount, signal, View } from "nsh";
import { Button, Text } from "maomi-ui";
import { Window } from "maomi-ui/platform";
import { Workspace } from "../apps/editor-studio/Workspace";
import type { StudioFiles } from "../apps/editor-studio/Documents";

mount(() => {
  const path = "/project/schedule.ts";
  const disk = new Map([[path, new TextEncoder().encode("早上好")]]);
  const files: StudioFiles = {
    open: async () => path,
    save: async name => name.endsWith(".maomi") ? "/project/" + name : path,
    read: async key => disk.get(key)!,
    write: async (key, data) => { disk.set(key, data); },
  };
  let guard: () => Promise<boolean>;
  const decision = signal("");
  return <Window id="main">
    <Workspace files={files} onGuard={check => { guard = check; }} />
    <View style={{ flexDirection: "row" }}>
      <Button label="退出检查" testID="check-guard" onPress={async () => decision.set(await guard() ? "允许退出" : "继续编辑")} />
      <Text>{decision()}</Text>
    </View>
  </Window>;
});
