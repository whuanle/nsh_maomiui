import { mount, signal, Text, View } from "nsh";
import { Window } from "nsh/desktop";
import { Button, FileUpload } from "../src/framework";

function Uploads() {
  const files = signal<File[]>([new File(["draft"], "draft.txt")]);
  const log = signal("");
  const preview = signal("");
  const aborted = signal(false);
  let finishFirst: (() => void) | undefined;
  return (
    <View style={{ padding: 12, gap: 10 }}>
      <FileUpload testID="auto" multiple autoUpload maxFiles={4} accept={["txt"]} maxSize={12}
        value={files()} onChange={next => { if (!next.some(f => f.name === "veto.txt")) files.set(next); }}
        beforeUpload={async file => {
          if (file.name === "skip.txt") return false;
          if (file.name === "invalid.txt") return new File(["x"], "bad.exe");
          return new File([(await file.text()).trim()], file.name);
        }}
        onUpload={async batch => log.set(log() + "|" + batch.length + ":" + await batch[0].text())} />
      <Text>{"log" + log()}</Text>
      <FileUpload testID="images" listType="picture-circle" drag pastable multiple maxFiles={2}
        resolveFiles={async uris => uris.map(uri => new File(["ok"], uri.split("/").pop()!))}
        onPreview={file => preview.set(file.name)} onRemove={file => file.name !== "keep.txt"} />
      <Text>{"preview " + preview()}</Text>
      <FileUpload testID="queue" defaultValue={[new File(["a"], "part.txt")]}
        onUpload={async (_, context) => {
          context.reportProgress(45);
          if (!finishFirst) {
            await new Promise<void>(resolve => { finishFirst = resolve; });
            aborted.set(context.signal.aborted);
            context.reportProgress(90);
            throw new Error("late rejection");
          }
        }} />
      <Button label="finish" onPress={() => finishFirst?.()} />
      <Text>{aborted() ? "aborted" : "ready"}</Text>
    </View>
  );
}

mount(() => <Window id="main"><Uploads /></Window>);
