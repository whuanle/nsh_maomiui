import { mount, signal, Text, View } from "nsh";
import { Window } from "nsh/desktop";
import { Button, FileUpload, type FilePreviewMode } from "../src/framework";

function Attachments() {
  const mode = signal<FilePreviewMode>("auto");
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20"><circle cx="10" cy="10" r="9" fill="red"/></svg>';
  return (
    <View style={{ padding: 12, gap: 10 }}>
      <FileUpload multiple previewMode={mode()} defaultValue={[
        new File(["id,name"], "table.csv"),
        new File([svg], "poster.svg", { type: "image/svg+xml" }),
        new File(["x"], "draft.project"),
      ]} renderIcon={file => file.name.endsWith(".project") ? <Text>project icon</Text> : null} />
      <Button testID="icons" label="Icons" onPress={() => mode.set("icon")} />
      <Button testID="plain" label="Plain" onPress={() => mode.set("none")} />
      <Button testID="auto" label="Auto" onPress={() => mode.set("auto")} />
    </View>
  );
}

mount(() => <Window id="main"><Attachments /></Window>);
