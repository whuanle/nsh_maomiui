import { mount } from "nsh";
import { Window } from "maomi-ui/platform";
import { EditorStudio, type StudioFiles } from "../cases/editor-studio";

mount(() => {
  const disk = new Map<string, Uint8Array>();
  let selected: string | null = null;
  const files: StudioFiles = {
    open: async () => selected,
    save: async name => name,
    read: async path => disk.get(path)!,
    async write(path, data) {
      if (new TextDecoder().decode(data).includes("deny")) throw Object.assign(new Error(), { code: "EACCES" });
      selected = path;
      disk.set(path, data);
    },
  };
  return <Window id="main"><EditorStudio files={files} /></Window>;
});
